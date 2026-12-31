"""Write the synthetic sample statement PDF to a file (optional CLI).

The app itself serves the sample in memory via GET /api/sample-statement.pdf;
this script only exists for offline inspection. Numbers are invented.
"""
import os
import sys

sys.path.insert(
    0, os.path.join(os.path.dirname(__file__), "..", "backend")
)

from app.services.sample_statement import build_sample_pdf  # noqa: E402

# Backwards-compatible alias for tests/tools importing build_pdf.
build_pdf = build_sample_pdf

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "sample-statement-synthetic.pdf"
    with open(target, "wb") as fh:
        fh.write(build_sample_pdf())
    print(f"Wrote synthetic sample PDF to {target}")
