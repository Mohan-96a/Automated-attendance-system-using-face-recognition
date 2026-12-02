"""
SmartAttend AI - Automated Attendance Report Generation Engine.
Produces styled multi-sheet Excel (.xlsx) workbooks and publication-quality PDF (.pdf)
attendance registers and audit documents.
Includes resilient zero-dependency pure Python builders when openpyxl or reportlab are not installed.
"""

import io
import time
import zipfile
import datetime
import logging
from typing import Dict, List, Any, Optional

logger = logging.getLogger("SmartAttend.ReportGenerator")


class ExcelReportGenerator:
    """Generates styled, professional Excel spreadsheets for attendance sessions."""

    @classmethod
    def generate_session_report(
        cls,
        session: Dict[str, Any],
        records: List[Dict[str, Any]],
    ) -> bytes:
        """
        Creates a formatted Excel file (.xlsx).
        Uses openpyxl if installed, otherwise uses built-in resilient SpreadsheetML .xlsx packager.
        """
        try:
            import openpyxl
            return cls._generate_with_openpyxl(session, records)
        except ImportError:
            logger.info("openpyxl not installed. Using resilient built-in XLSX engine.")
            return cls._generate_builtin_xlsx(session, records)

    @staticmethod
    def _generate_with_openpyxl(session: Dict[str, Any], records: List[Dict[str, Any]]) -> bytes:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
        from openpyxl.utils import get_column_letter

        wb = openpyxl.Workbook()
        ws1 = wb.active
        ws1.title = "Attendance Register"
        ws1.views.sheetView[0].showGridLines = True

        title_font = Font(name="Calibri", size=16, bold=True, color="1E3A8A")
        sub_font = Font(name="Calibri", size=10, italic=True, color="475569")
        header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
        
        present_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
        present_font = Font(name="Calibri", size=11, bold=True, color="166534")
        
        late_fill = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
        late_font = Font(name="Calibri", size=11, bold=True, color="92400E")
        
        absent_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
        absent_font = Font(name="Calibri", size=11, bold=True, color="991B1B")

        thin_border = Border(
            left=Side(style="thin", color="CBD5E1"),
            right=Side(style="thin", color="CBD5E1"),
            top=Side(style="thin", color="CBD5E1"),
            bottom=Side(style="thin", color="CBD5E1"),
        )

        ws1.merge_cells("A1:G1")
        ws1["A1"] = "🎓 SmartAttend AI — Official Attendance Register"
        ws1["A1"].font = title_font
        ws1["A1"].alignment = Alignment(horizontal="left", vertical="center")

        ws1.merge_cells("A2:G2")
        ws1["A2"] = f"Generated on {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')} | Session: {session.get('id', 'N/A')}"
        ws1["A2"].font = sub_font

        metadata = [
            ("Course / Subject:", session.get("subject_name", "N/A"), "Classroom:", session.get("classroom_name", session.get("classroom_id", "N/A"))),
            ("Faculty In-Charge:", session.get("faculty_name", "N/A"), "Date:", session.get("date", "N/A")),
            ("Scheduled Time:", f"{session.get('start_time', 'N/A')} - {session.get('end_time', 'N/A')}", "Status:", session.get("status", "COMPLETED")),
        ]
        
        row_idx = 4
        meta_label_font = Font(name="Calibri", size=10, bold=True, color="334155")
        meta_val_font = Font(name="Calibri", size=10, color="0F172A")
        meta_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")

        for m in metadata:
            ws1.cell(row=row_idx, column=1, value=m[0]).font = meta_label_font
            ws1.cell(row=row_idx, column=1).fill = meta_fill
            ws1.cell(row=row_idx, column=2, value=m[1]).font = meta_val_font
            ws1.cell(row=row_idx, column=4, value=m[2]).font = meta_label_font
            ws1.cell(row=row_idx, column=4).fill = meta_fill
            ws1.cell(row=row_idx, column=5, value=m[3]).font = meta_val_font
            row_idx += 1

        row_idx += 1

        headers = ["#", "Student ID", "Student Full Name", "Status", "Time", "Method", "Confidence %"]
        for col_idx, h in enumerate(headers, 1):
            cell = ws1.cell(row=row_idx, column=col_idx, value=h)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = thin_border
        ws1.row_dimensions[row_idx].height = 24

        row_idx += 1
        present_count = 0
        absent_count = 0
        late_count = 0

        for idx, rec in enumerate(records, 1):
            status = rec.get("status", "ABSENT").upper()
            is_late = rec.get("is_late", False)
            if status == "PRESENT":
                if is_late:
                    late_count += 1
                else:
                    present_count += 1
            else:
                absent_count += 1

            ws1.cell(row=row_idx, column=1, value=idx).alignment = Alignment(horizontal="center")
            ws1.cell(row=row_idx, column=2, value=rec.get("student_id", "N/A")).alignment = Alignment(horizontal="center")
            ws1.cell(row=row_idx, column=3, value=rec.get("student_name", "N/A"))
            
            status_cell = ws1.cell(row=row_idx, column=4, value="LATE" if (status == "PRESENT" and is_late) else status)
            status_cell.alignment = Alignment(horizontal="center")
            if status == "PRESENT":
                if is_late:
                    status_cell.fill = late_fill
                    status_cell.font = late_font
                else:
                    status_cell.fill = present_fill
                    status_cell.font = present_font
            else:
                status_cell.fill = absent_fill
                status_cell.font = absent_font

            ws1.cell(row=row_idx, column=5, value=rec.get("timestamp") or "—").alignment = Alignment(horizontal="center")
            ws1.cell(row=row_idx, column=6, value=rec.get("verification_method", "NONE")).alignment = Alignment(horizontal="center")
            
            conf = rec.get("confidence_score")
            conf_str = f"{conf:.1f}%" if conf and conf > 0 else "—"
            ws1.cell(row=row_idx, column=7, value=conf_str).alignment = Alignment(horizontal="center")

            for c in range(1, 8):
                ws1.cell(row=row_idx, column=c).border = thin_border
            ws1.row_dimensions[row_idx].height = 20
            row_idx += 1

        for col in ws1.columns:
            col_letter = get_column_letter(col[0].column)
            ws1.column_dimensions[col_letter].width = 18

        buf = io.BytesIO()
        wb.save(buf)
        return buf.getvalue()

    @staticmethod
    def _generate_builtin_xlsx(session: Dict[str, Any], records: List[Dict[str, Any]]) -> bytes:
        """
        Pure Python standard OpenXML .xlsx generator with zero third-party dependencies.
        Produces genuine, valid Microsoft Excel (.xlsx) file with sheet1.xml and workbook.xml.
        """
        import xml.sax.saxutils as saxutils

        def escape(val: Any) -> str:
            return saxutils.escape(str(val if val is not None else ""))

        # Build sheet rows XML
        rows_xml = []
        
        # Row 1: Title
        rows_xml.append(
            '<row r="1">'
            '<c r="A1" t="inlineStr"><is><t>SmartAttend AI - Official Attendance Register</t></is></c>'
            '</row>'
        )
        
        # Row 2: Metadata
        meta_str = f"Session: {escape(session.get('id', 'N/A'))} | Subject: {escape(session.get('subject_name', 'N/A'))} | Date: {escape(session.get('date', 'N/A'))}"
        rows_xml.append(
            '<row r="2">'
            f'<c r="A2" t="inlineStr"><is><t>{meta_str}</t></is></c>'
            '</row>'
        )

        # Row 4: Header
        headers = ["#", "Student ID", "Student Name", "Status", "Time", "Method", "Confidence"]
        header_cols = ["A", "B", "C", "D", "E", "F", "G"]
        c_xml = "".join(f'<c r="{col}4" t="inlineStr"><is><t>{escape(h)}</t></is></c>' for col, h in zip(header_cols, headers))
        rows_xml.append(f'<row r="4">{c_xml}</row>')

        # Data Rows
        r_num = 5
        for idx, rec in enumerate(records, 1):
            st = escape(rec.get("status", "ABSENT"))
            sid = escape(rec.get("student_id", "N/A"))
            sname = escape(rec.get("student_name", "N/A"))
            t_str = escape(rec.get("timestamp") or "—")
            method = escape(rec.get("verification_method", "NONE"))
            conf = rec.get("confidence_score")
            conf_str = f"{conf:.1f}%" if conf and conf > 0 else "—"

            row_cells = [
                f'<c r="A{r_num}" t="inlineStr"><is><t>{idx}</t></is></c>',
                f'<c r="B{r_num}" t="inlineStr"><is><t>{sid}</t></is></c>',
                f'<c r="C{r_num}" t="inlineStr"><is><t>{sname}</t></is></c>',
                f'<c r="D{r_num}" t="inlineStr"><is><t>{st}</t></is></c>',
                f'<c r="E{r_num}" t="inlineStr"><is><t>{t_str}</t></is></c>',
                f'<c r="F{r_num}" t="inlineStr"><is><t>{method}</t></is></c>',
                f'<c r="G{r_num}" t="inlineStr"><is><t>{conf_str}</t></is></c>',
            ]
            rows_xml.append(f'<row r="{r_num}">{"".join(row_cells)}</row>')
            r_num += 1

        sheet_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            '<sheetData>'
            + "".join(rows_xml)
            + '</sheetData>'
            '</worksheet>'
        )

        content_types = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            '</Types>'
        )

        root_rels = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            '</Relationships>'
        )

        workbook_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            '<sheets>'
            '<sheet name="Attendance Register" sheetId="1" r:id="rId1"/>'
            '</sheets>'
            '</workbook>'
        )

        wb_rels = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            '</Relationships>'
        )

        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("[Content_Types].xml", content_types)
            zf.writestr("_rels/.rels", root_rels)
            zf.writestr("xl/workbook.xml", workbook_xml)
            zf.writestr("xl/_rels/workbook.xml.rels", wb_rels)
            zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)

        return buf.getvalue()


class PDFReportGenerator:
    """Generates official publication-grade PDF attendance documentation."""

    @classmethod
    def generate_session_report(
        cls,
        session: Dict[str, Any],
        records: List[Dict[str, Any]],
    ) -> bytes:
        """
        Creates a PDF report.
        Uses reportlab if available, otherwise uses built-in resilient standard PDF 1.4 writer.
        """
        try:
            import reportlab
            return cls._generate_with_reportlab(session, records)
        except ImportError:
            logger.info("reportlab not installed. Using resilient built-in standard PDF engine.")
            return cls._generate_builtin_pdf(session, records)

    @staticmethod
    def _generate_with_reportlab(session: Dict[str, Any], records: List[Dict[str, Any]]) -> bytes:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import (
            SimpleDocTemplate,
            Paragraph,
            Spacer,
            Table,
            TableStyle,
            HRFlowable,
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36,
        )

        styles = getSampleStyleSheet()
        elements = []

        title_style = ParagraphStyle(
            "DocTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=18,
            textColor=colors.HexColor("#1E3A8A"),
            spaceAfter=4,
        )
        subtitle_style = ParagraphStyle(
            "DocSubtitle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=10,
            textColor=colors.HexColor("#475569"),
            spaceAfter=12,
        )
        cell_style = ParagraphStyle(
            "CellNormal",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=9,
            textColor=colors.HexColor("#0F172A"),
        )
        cell_bold = ParagraphStyle(
            "CellBold",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            textColor=colors.HexColor("#0F172A"),
        )

        elements.append(Paragraph("SmartAttend AI — Automated Attendance Report", title_style))
        elements.append(
            Paragraph(
                f"Biometric Face Recognition Attendance System | Session ID: {session.get('id', 'N/A')}",
                subtitle_style,
            )
        )
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#1E3A8A"), spaceAfter=10))

        # Metadata Summary Grid
        meta_data = [
            [
                Paragraph("<b>Course:</b>", cell_style),
                Paragraph(session.get("subject_name", "N/A"), cell_style),
                Paragraph("<b>Classroom:</b>", cell_style),
                Paragraph(session.get("classroom_name", session.get("classroom_id", "N/A")), cell_style),
            ],
            [
                Paragraph("<b>Faculty:</b>", cell_style),
                Paragraph(session.get("faculty_name", "N/A"), cell_style),
                Paragraph("<b>Date:</b>", cell_style),
                Paragraph(session.get("date", "N/A"), cell_style),
            ],
        ]

        meta_table = Table(meta_data, colWidths=[65, 200, 75, 200])
        meta_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("PADDING", (0, 0), (-1, -1), 4),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ])
        )
        elements.append(meta_table)
        elements.append(Spacer(1, 12))

        # Table
        table_rows = [
            [
                Paragraph("<b>#</b>", cell_bold),
                Paragraph("<b>Student ID</b>", cell_bold),
                Paragraph("<b>Student Name</b>", cell_bold),
                Paragraph("<b>Status</b>", cell_bold),
                Paragraph("<b>Time</b>", cell_bold),
                Paragraph("<b>Confidence</b>", cell_bold),
            ]
        ]

        for idx, r in enumerate(records, 1):
            st = r.get("status", "ABSENT").upper()
            is_late = r.get("is_late", False)
            st_color = "#D97706" if is_late else ("#16A34A" if st == "PRESENT" else "#DC2626")
            st_label = "LATE" if is_late else st

            status_p = Paragraph(f"<font color='{st_color}'><b>{st_label}</b></font>", cell_style)
            conf = r.get("confidence_score")
            conf_str = f"{conf:.1f}%" if conf and conf > 0 else "—"

            table_rows.append([
                Paragraph(str(idx), cell_style),
                Paragraph(r.get("student_id", "N/A"), cell_style),
                Paragraph(r.get("student_name", "N/A"), cell_style),
                status_p,
                Paragraph(r.get("timestamp") or "—", cell_style),
                Paragraph(conf_str, cell_style),
            ])

        reg_table = Table(table_rows, colWidths=[30, 80, 190, 75, 100, 65])
        reg_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 4),
            ])
        )
        elements.append(reg_table)
        doc.build(elements)
        return buffer.getvalue()

    @staticmethod
    def _generate_builtin_pdf(session: Dict[str, Any], records: List[Dict[str, Any]]) -> bytes:
        """
        Pure Python standard PDF 1.4 document generator with zero third-party dependencies.
        Outputs an authentic, printable PDF document containing header, metadata and attendance table.
        """
        def _pdf_text(val: Any) -> str:
            text = str(val if val is not None else "-")
            text = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            return text.encode("latin1", errors="replace").decode("latin1")

        buf = io.BytesIO()
        
        # Build text stream
        lines = [
            "BT",
            "/F1 18 Tf",
            "50 750 Td",
            "(SmartAttend AI - Official Attendance Report) Tj",
            "ET",
            "BT",
            "/F1 10 Tf",
            "50 730 Td",
            f"(Session: {_pdf_text(session.get('id', 'N/A'))}  |  Date: {_pdf_text(session.get('date', 'N/A'))}  |  Subject: {_pdf_text(session.get('subject_name', 'N/A'))}) Tj",
            "ET",
            # Draw line
            "0.12 0.23 0.54 RG",
            "2 w",
            "50 715 m 550 715 l S",
            # Table Header
            "BT",
            "/F2 11 Tf",
            "50 690 Td (No.) Tj",
            "80 690 Td (Student ID) Tj",
            "170 690 Td (Student Name) Tj",
            "340 690 Td (Status) Tj",
            "410 690 Td (Time) Tj",
            "490 690 Td (Confidence) Tj",
            "ET",
            # Separator line
            "0.7 0.7 0.7 RG",
            "1 w",
            "50 680 m 550 680 l S",
        ]

        y = 660
        for idx, rec in enumerate(records, 1):
            sid = _pdf_text(rec.get("student_id", "N/A"))
            sname = _pdf_text(rec.get("student_name", "N/A"))
            st = _pdf_text(rec.get("status", "ABSENT"))
            ts = _pdf_text(rec.get("timestamp") or "-")
            conf = rec.get("confidence_score")
            conf_str = f"{conf:.1f}%" if conf and conf > 0 else "-"

            lines.extend([
                "BT",
                "/F1 9 Tf",
                f"50 {y} Td ({idx}) Tj",
                f"80 {y} Td ({sid}) Tj",
                f"170 {y} Td ({sname}) Tj",
                f"340 {y} Td ({st}) Tj",
                f"410 {y} Td ({ts}) Tj",
                f"490 {y} Td ({conf_str}) Tj",
                "ET",
            ])
            y -= 20
            if y < 80:
                break  # Page boundary

        stream_data = "\n".join(lines).encode("latin1", errors="replace")
        stream_len = len(stream_data)

        # PDF structure objects
        obj1 = b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
        obj2 = b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
        obj3 = (
            b"3 0 obj\n"
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\n"
            b"endobj\n"
        )
        obj4 = (
            f"4 0 obj\n<< /Length {stream_len} >>\nstream\n".encode("latin1")
            + stream_data
            + b"\nendstream\nendobj\n"
        )
        obj5 = b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
        obj6 = b"6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"

        header = b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"
        
        offsets = [0]
        curr_offset = len(header)
        
        objects = [obj1, obj2, obj3, obj4, obj5, obj6]
        for obj in objects:
            offsets.append(curr_offset)
            curr_offset += len(obj)

        xref = (
            f"xref\n0 {len(offsets)}\n"
            f"0000000000 65535 f \n"
            + "".join(f"{off:010d} 00000 n \n" for off in offsets[1:])
        ).encode("latin1")

        trailer = (
            f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\n"
            f"startxref\n{curr_offset}\n%%EOF\n"
        ).encode("latin1")

        buf.write(header)
        for obj in objects:
            buf.write(obj)
        buf.write(xref)
        buf.write(trailer)

        return buf.getvalue()
