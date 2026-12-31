import io
import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "scripts"))

from generate_sample_pdf import build_pdf  # noqa: E402

from app import create_app  # noqa: E402
from app.services.advanced_metrics import calculate_cagr  # noqa: E402
from app.services.excel_generator import generate_excel  # noqa: E402
from app.services.financial_metrics import calculate_growth, calculate_margins  # noqa: E402
from app.services.income_statement_extractor import extract_income_statement_v3  # noqa: E402


@pytest.fixture()
def sample_pdf(tmp_path):
    path = tmp_path / "sample.pdf"
    path.write_bytes(build_pdf())
    return str(path)


@pytest.fixture()
def client(tmp_path, monkeypatch):
    app = create_app()
    app.config["UPLOAD_FOLDER"] = str(tmp_path / "uploads")
    app.config["OUTPUT_FOLDER"] = str(tmp_path / "outputs")
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(app.config["OUTPUT_FOLDER"], exist_ok=True)
    app.config["TESTING"] = True
    return app.test_client()


def test_extractor_reads_synthetic_statement(sample_pdf):
    data = extract_income_statement_v3(sample_pdf)
    assert data["periods"] == ["FY25", "FY24", "FY23"]
    rows = {r["line_item"]: r for r in data["rows"]}
    assert rows["Revenue"]["FY25"] == 12500.0
    assert rows["Profit After Tax"]["FY23"] == 650.0
    assert len(data["rows"]) == 9  # deduped mapped line items


def test_margins_and_growth(sample_pdf):
    data = extract_income_statement_v3(sample_pdf)
    metrics = calculate_margins(data)
    assert metrics["ebitda_margin"]["FY25"] == pytest.approx(25.0)
    assert metrics["pat_margin"]["FY25"] == pytest.approx(12.56, abs=0.01)
    assert metrics["revenue_growth"]["FY25"] == pytest.approx(15.74, abs=0.01)
    assert calculate_growth(110, 100) == pytest.approx(10.0)
    assert calculate_growth(110, 0) is None
    assert calculate_growth(None, 100) is None


def test_cagr_guards():
    assert calculate_cagr(100, 121, 2) == pytest.approx(10.0)
    assert calculate_cagr(0, 121, 2) is None
    assert calculate_cagr(-100, 121, 2) is None
    assert calculate_cagr(100, None, 2) is None


def test_excel_percent_cells_store_fractions(sample_pdf, tmp_path):
    from openpyxl import load_workbook

    data = extract_income_statement_v3(sample_pdf)
    metrics = calculate_margins(data)
    out = str(tmp_path / "report.xlsx")
    generate_excel(data, {"statement_type": "Standalone", "currency": "INR"}, metrics, out)
    wb = load_workbook(out)
    assert wb.sheetnames == ["Income Statement", "Financial Metrics", "Executive Summary"]
    values = [
        c.value
        for row in wb["Financial Metrics"].iter_rows()
        for c in row
        if isinstance(c.value, (int, float))
    ]
    # 25% EBITDA margin must be stored as 0.25 for the 0.00% format, not 25.
    assert any(abs(v - 0.25) < 1e-9 for v in values)
    assert not any(v > 2 for v in values)


def test_api_end_to_end_upload_extract_download(client):
    pdf = build_pdf()
    up = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(pdf), "statement.pdf")},
        content_type="multipart/form-data",
    )
    assert up.status_code == 200
    file_id = up.get_json()["file_id"]

    ex = client.post(f"/api/extract/{file_id}")
    assert ex.status_code == 200
    body = ex.get_json()
    assert body["periods"] == ["FY25", "FY24", "FY23"]
    assert body["metadata"]["currency"] == "INR"
    assert body["metadata"]["unit"] == "Crores"
    assert body["metrics"]["ebitda_margin"]["FY25"] == pytest.approx(25.0)
    assert body["metrics"]["revenue_cagr"]["CAGR"] == pytest.approx(16.56, abs=0.01)

    dl = client.get(f"/api/download/{file_id}")
    assert dl.status_code == 200
    assert dl.data[:2] == b"PK"  # xlsx zip signature


def test_api_rejects_non_pdf_and_bad_ids(client):
    bad = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(b"not a pdf"), "statement.pdf")},
        content_type="multipart/form-data",
    )
    assert bad.status_code == 400
    assert client.post("/api/extract/../../etc").status_code in (400, 404)
    assert client.get("/api/download/not-a-uuid").status_code == 400
    assert client.get("/api/health").get_json()["status"] == "ok"


def test_extract_unparseable_pdf_returns_422(client):
    # Valid PDF container, but no income-statement header.
    pdf = build_pdf(["Hello world", "No financials here"])
    up = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(pdf), "x.pdf")},
        content_type="multipart/form-data",
    )
    file_id = up.get_json()["file_id"]
    ex = client.post(f"/api/extract/{file_id}")
    assert ex.status_code == 422
    assert "No income statement" in ex.get_json()["error"]


def test_sample_endpoint_serves_generated_pdf(client):
    res = client.get("/api/sample-statement.pdf")
    assert res.status_code == 200
    assert res.mimetype == "application/pdf"
    assert res.data.startswith(b"%PDF")
    assert b"Synthetic Sample" in res.data

    # The generated sample must extract to the same metrics as before.
    up = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(res.data), "sample-statement-synthetic.pdf")},
        content_type="multipart/form-data",
    )
    assert up.status_code == 200
    ex = client.post(f"/api/extract/{up.get_json()['file_id']}")
    assert ex.status_code == 200
    body = ex.get_json()
    assert body["periods"] == ["FY25", "FY24", "FY23"]
    assert body["metrics"]["ebitda_margin"]["FY25"] == pytest.approx(25.0)
    assert body["metrics"]["revenue_growth"]["FY25"] == pytest.approx(15.74, abs=0.01)
    assert body["metrics"]["revenue_cagr"]["CAGR"] == pytest.approx(16.56, abs=0.01)
