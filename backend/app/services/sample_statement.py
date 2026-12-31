"""Synthetic sample statement PDF, generated in memory.

Served by GET /api/sample-statement.pdf so no binary sample file ships
in the repository. Numbers are invented for demonstration only.
"""
LINES = [
    "Acme Industries Limited (Synthetic Sample)",
    "Standalone Statement of Profit and Loss",
    "Rs. in crores",
    "",
    "Particulars                    FY25      FY24      FY23",
    "Revenue from operations        12,500    10,800    9,200",
    "Other income                   320       260       210",
    "Total                          12,820    11,060    9,410",
    "EBITDA                         3,125     2,484     1,932",
    "Total finance costs            410       455       502",
    "Depreciation and amortisation  620       590       560",
    "Profit before tax              2,095     1,439     870",
    "Tax expense                    525       360       220",
    "Profit after tax               1,570     1,079     650",
    "",
    "Synthetic sample generated for demonstration. Not a real company filing.",
]


def _escape(text: str) -> str:
    return text.replace("\\", r"\\").replace("(", r"\(").replace(")", r"\)")


def build_sample_pdf(lines=LINES) -> bytes:
    content = ["BT", "/F1 11 Tf", "48 780 Td", "15 TL"]
    for line in lines:
        content.append(f"({_escape(line)}) Tj")
        content.append("T*")
    content.append("ET")
    stream = "\n".join(content).encode("latin-1")

    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] "
        b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>",
    ]

    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for i, obj in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{i} 0 obj\n".encode() + obj + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n".encode()
    out += b"0000000000 65535 f \n"
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref}\n%%EOF\n"
    ).encode()
    return bytes(out)


