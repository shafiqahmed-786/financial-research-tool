import os

from flask import Blueprint, current_app, jsonify, send_file

from app.routes.extract import is_valid_file_id

download_bp = Blueprint("download", __name__)


@download_bp.route("/download/<file_id>", methods=["GET"])
def download(file_id):
    if not is_valid_file_id(file_id):
        return jsonify({"error": "Invalid file id"}), 400
    file_path = os.path.join(current_app.config["OUTPUT_FOLDER"], f"{file_id}.xlsx")
    if not os.path.exists(file_path):
        return jsonify({"error": "File not found"}), 404
    return send_file(
        file_path,
        as_attachment=True,
        download_name="financial-research-report.xlsx",
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
