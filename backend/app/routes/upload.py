from flask import Blueprint, current_app, jsonify, request

from app.utils.file_manager import save_file

upload_bp = Blueprint("upload", __name__)


@upload_bp.route("/upload", methods=["POST"])
def upload_file():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "Empty filename"}), 400
    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400
    header = file.stream.read(5)
    file.stream.seek(0)
    if header != b"%PDF-":
        return jsonify({"error": "File is not a valid PDF"}), 400
    file_id, _path = save_file(file, current_app.config["UPLOAD_FOLDER"])
    return jsonify({"file_id": file_id, "message": "File uploaded successfully"})
