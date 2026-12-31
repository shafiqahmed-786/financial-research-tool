from flask import Blueprint, Response

from app.services.sample_statement import build_sample_pdf

sample_bp = Blueprint("sample", __name__)


@sample_bp.route("/sample-statement.pdf", methods=["GET"])
def sample_statement():
    """Clearly-labelled synthetic sample, generated in memory (no file on disk)."""
    return Response(
        build_sample_pdf(),
        mimetype="application/pdf",
        headers={
            "Content-Disposition": 'inline; filename="sample-statement-synthetic.pdf"'
        },
    )
