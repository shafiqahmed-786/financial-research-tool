import os
import re

from flask import Blueprint, current_app, jsonify

from app.services.advanced_metrics import add_cagr
from app.services.excel_generator import generate_excel
from app.services.financial_metrics import calculate_margins
from app.services.income_statement_extractor import extract_income_statement_v3
from app.services.metadata_detector import detect_metadata
from app.services.validation import validate_income_statement

extract_bp = Blueprint("extract", __name__)

_FILE_ID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I
)


def is_valid_file_id(file_id):
    return bool(_FILE_ID_RE.match(file_id or ""))


def analyse_pdf(upload_path):
    """Run the deterministic extraction + metrics pipeline on one PDF."""
    income_data = extract_income_statement_v3(upload_path)
    if not income_data["periods"] or not income_data["rows"]:
        raise ValueError(
            "No income statement could be extracted. Expected a text-based PDF "
            "with a 'Particulars FY..' header row and mapped line items "
            "(revenue, EBITDA, profit after tax, ...)."
        )
    warnings = validate_income_statement(income_data)
    metrics = add_cagr(calculate_margins(income_data), income_data)
    metadata = detect_metadata(upload_path)
    return {
        "metadata": metadata,
        "periods": income_data["periods"],
        "income_statement": income_data["rows"],
        "metrics": metrics,
        "warnings": warnings,
        "_income_data": income_data,
    }


@extract_bp.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "financial-research-tool"})


@extract_bp.route("/extract/<file_id>", methods=["POST"])
def extract(file_id):
    if not is_valid_file_id(file_id):
        return jsonify({"error": "Invalid file id"}), 400
    upload_path = os.path.join(current_app.config["UPLOAD_FOLDER"], f"{file_id}.pdf")
    if not os.path.exists(upload_path):
        return jsonify({"error": "File not found"}), 404
    try:
        result = analyse_pdf(upload_path)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 422
    except Exception:
        current_app.logger.exception("Extraction failed for %s", file_id)
        return jsonify({"error": "Could not parse this PDF."}), 422
    income_data = result.pop("_income_data")
    output_path = os.path.join(current_app.config["OUTPUT_FOLDER"], f"{file_id}.xlsx")
    generate_excel(income_data, result["metadata"], result["metrics"], output_path)
    result["file_id"] = file_id
    return jsonify(result)
