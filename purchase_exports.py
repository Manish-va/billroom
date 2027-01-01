"""Generate portable reports from saved Billroom purchases."""

from datetime import date
from contextlib import closing
from decimal import Decimal
from io import BytesIO
from pathlib import Path


MAX_PURCHASES = 100
MAX_PROOFS = 30
MAX_PROOF_PAGES = 45
MAX_PROOF_BYTES = 24 * 1024 * 1024
RECEIPT_FONT_DIR = Path(__file__).resolve().parent / "receipt-assets" / "pdf-fonts"


class ExportError(Exception):
    pass


def amount(value):
    return Decimal(value) if value not in (None, "") else None


def purchase_date(value):
    return date.fromisoformat(value) if value else None


def payment_summary(purchase):
    total = amount(purchase.get("total"))
    payments = purchase.get("payments", [])
    paid = sum((amount(pay.get("amount")) or Decimal(0) for pay in payments if not pay.get("reviewRequired")),
               Decimal(0))
    review = any(pay.get("reviewRequired") or (pay.get("receipts") and not pay.get("amount")) for pay in payments)
    override = purchase.get("paymentOverride")
    marked_paid = override == "paid" or (override == "paid_default" and not paid)
    if marked_paid:
        status, balance = "Paid", Decimal(0)
    else:
        balance = max(Decimal(0), total - paid) if total is not None else None
        if not paid and override == "unpaid":
            status = "Unpaid"
        elif total is not None and paid >= total:
            status = "Paid"
        elif paid:
            status = "Partial" if total is not None else "Payment recorded"
        elif review:
            status = "Needs review"
        else:
            status = "Unpaid" if total is not None else "No total"
    recorded = None if not paid and (marked_paid or review) else paid
    return total, recorded, balance, status


def filenames(files):
    return ", ".join(file["name"] for file in files)


def write_excel(purchases):
    import xlsxwriter

    output = BytesIO()
    with xlsxwriter.Workbook(output, {"in_memory": True, "strings_to_formulas": False, "strings_to_urls": False}) as book:
        book.set_properties({"title": "Billroom purchases", "subject": "Selected purchases, items, and payments"})
        title = book.add_format({"font_name": "Calibri", "font_size": 16, "bold": True, "font_color": "#192438"})
        header = book.add_format({"font_name": "Calibri", "font_size": 11, "bold": True,
                                  "font_color": "#FFFFFF", "bg_color": "#253750", "valign": "vcenter"})
        body = {"font_name": "Calibri", "font_size": 11, "valign": "top"}
        styles = {
            "text": book.add_format({**body, "text_wrap": True}),
            "date": book.add_format({**body, "num_format": "dd mmm yyyy"}),
            "quantity": book.add_format({**body, "num_format": "0.###"}),
            "money": book.add_format({**body, "num_format": "#,##0.00"}),
        }

        def sheet(name, columns, rows):
            page = book.add_worksheet(name)
            page.hide_gridlines(2)
            page.set_row(1, 24)
            page.set_row(3, 22)
            page.set_column(0, 0, 2)
            page.write_string(1, 1, name, title)
            for index, (label, width, _) in enumerate(columns, 1):
                page.set_column(index, index, width)
                page.write_string(3, index, label, header)
            last = 3
            for row_index, row in enumerate(rows, 4):
                last = row_index
                for column, (value, (_, _, kind)) in enumerate(zip(row, columns), 1):
                    if value is None or value == "":
                        continue
                    if kind == "date":
                        page.write_datetime(row_index, column, value, styles[kind])
                    elif kind in ("quantity", "money"):
                        page.write_number(row_index, column, float(value), styles[kind])
                    else:
                        page.write_string(row_index, column, str(value), styles[kind])
            page.freeze_panes(4, 0)
            page.autofilter(3, 1, last, len(columns))

        purchase_id = ("Purchase ID", 38, "text")
        shop = ("Shop or provider", 25, "text")
        reference = ("Bill or booking reference", 25, "text")
        day = ("Purchase date", 17, "date")

        def keys(purchase):
            return purchase["id"], purchase.get("shop", ""), purchase.get("reference", ""), purchase_date(purchase.get("date"))

        def purchase_rows():
            for purchase in purchases:
                total, paid, balance, status = payment_summary(purchase)
                yield (*keys(purchase), status, total, paid, balance, purchase.get("addedBy"), purchase.get("editedBy"),
                       filenames(purchase.get("bills", [])), purchase.get("notes"))

        def item_rows():
            for purchase in purchases:
                for item in purchase.get("items", []):
                    yield (*keys(purchase), item["name"], item.get("kind", "").capitalize(),
                           amount(item.get("quantity")), item.get("unit"), amount(item.get("price")),
                           filenames(item.get("photos", [])))

        def payment_rows():
            for purchase in purchases:
                for payment in purchase.get("payments", []):
                    yield (*keys(purchase), purchase_date(payment.get("date")), payment.get("method"),
                           payment.get("reference"), amount(payment.get("amount")), payment.get("receiptStatus", "").capitalize(),
                           "Needs review" if payment.get("reviewRequired") or (payment.get("receipts") and not payment.get("amount")) else "Recorded",
                           filenames(payment.get("receipts", [])))

        sheet("Purchases", (purchase_id, shop, reference, day, ("Payment status", 20, "text"),
              ("Bill total (INR)", 18, "money"), ("Recorded payments (INR)", 24, "money"), ("Balance (INR)", 17, "money"),
              ("Added by", 23, "text"), ("Last edited by", 23, "text"), ("Bill file names", 34, "text"), ("Notes", 42, "text")),
              purchase_rows())
        sheet("Items", (purchase_id, shop, reference, day, ("Product or service", 30, "text"), ("Type", 13, "text"),
              ("Quantity", 12, "quantity"), ("Unit", 13, "text"), ("Unit price (INR)", 18, "money"), ("Photo file names", 34, "text")),
              item_rows())
        sheet("Payments", (purchase_id, shop, reference, day, ("Payment date", 17, "date"), ("Method", 19, "text"),
              ("Transaction reference", 25, "text"), ("Amount (INR)", 17, "money"), ("Receipt status", 19, "text"),
              ("Review", 18, "text"), ("Receipt file names", 34, "text")),
              payment_rows())
    return output.getvalue()


def write_payment_pdf(purchases, load_proof):
    import pypdfium2 as pdfium
    from PIL import Image, ImageOps
    from pillow_heif import register_heif_opener
    from reportlab.lib.colors import HexColor
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfgen import canvas

    register_heif_opener()
    pdfmetrics.registerFont(TTFont("ReceiptSans", str(RECEIPT_FONT_DIR / "LiberationSans-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("ReceiptSansBold", str(RECEIPT_FONT_DIR / "LiberationSans-Bold.ttf")))
    output = BytesIO()
    report = canvas.Canvas(output, pagesize=A4, pageCompression=1)
    report.setTitle("Billroom payment report")
    width, height = A4
    margin = 40
    dark = HexColor("#192438")
    muted = HexColor("#516077")
    line = HexColor("#DCE3EC")
    proofs = [(purchase, pay, proof) for purchase in purchases
              for pay in purchase.get("payments", []) for proof in pay.get("receipts", [])]
    if len(proofs) > MAX_PROOFS:
        raise ExportError("This selection contains too many payment receipts. Select fewer purchases for the PDF.")

    def display(value, size, max_width, font="ReceiptSans"):
        value = " ".join(str(value or "").split())
        if pdfmetrics.stringWidth(value, font, size) <= max_width:
            return value
        while value and pdfmetrics.stringWidth(value + "...", font, size) > max_width:
            value = value[:-1]
        return value.rstrip() + "..."

    def page(title, subtitle):
        report.setFillColor(dark)
        report.setFont("ReceiptSansBold", 11)
        report.drawString(margin, height - 42, "Billroom")
        report.setFont("ReceiptSansBold", 24)
        report.drawString(margin, height - 74, title)
        report.setFont("ReceiptSans", 10)
        report.setFillColor(muted)
        report.drawString(margin, height - 94, display(subtitle, 10, width - 2 * margin))
        report.setStrokeColor(line)
        report.line(margin, 44, width - margin, 44)
        report.setFont("ReceiptSans", 9)
        report.drawString(margin, 29, f"Exported {date.today():%d %b %Y}")
        report.drawRightString(width - margin, 29, str(report.getPageNumber()))

    def display_amount(value):
        return "-" if value is None else f"{value:,.2f}"

    columns = ((40, "Purchase"), (224, "Status"), (328, "Total"), (407, "Recorded"), (485, "Balance"))
    for offset in range(0, len(purchases), 15):
        page("Payment report", f"{len(purchases)} selected purchase(s). Amounts in INR. Receipt images and PDF pages follow.")
        y = height - 136
        report.setFillColor(dark)
        report.setFont("ReceiptSansBold", 10)
        for x, label in columns:
            report.drawString(x, y, label)
        for purchase in purchases[offset:offset + 15]:
            y -= 35
            total, recorded, balance, status = payment_summary(purchase)
            report.setStrokeColor(line)
            report.line(margin, y - 16, width - margin, y - 16)
            report.setFillColor(dark)
            report.setFont("ReceiptSansBold", 10)
            report.drawString(40, y, display(purchase.get("shop") or "Untitled purchase", 10, 174, "ReceiptSansBold"))
            report.setFont("ReceiptSans", 9)
            reference = purchase.get("reference") or "No reference"
            day = purchase_date(purchase.get("date"))
            subline = f"{reference}  |  {day:%d %b %Y}" if day else reference
            report.setFillColor(muted)
            report.drawString(40, y - 12, display(subline, 9, 174))
            report.setFillColor(dark)
            report.setFont("ReceiptSans", 10)
            report.drawString(224, y, display(status, 10, 94))
            override = purchase.get("paymentOverride")
            if override == "paid" or (override == "paid_default" and recorded is None):
                report.setFont("ReceiptSans", 8)
                report.drawString(224, y - 12, "Paid by default" if override == "paid_default" else "Marked manually")
                report.setFont("ReceiptSans", 10)
            for end, value in zip((369, 448, 555), (total, recorded, balance)):
                report.drawRightString(end, y, display_amount(value))
        report.showPage()

    def proof_page(purchase, payment, proof, image=None, position=None):
        label = "Payment receipt"
        reference = purchase.get("reference") or purchase.get("id")
        vendor = purchase.get("shop") or "Untitled purchase"
        page(label, f"{vendor}  |  {reference}")
        report.setFont("ReceiptSansBold", 11)
        report.setFillColor(dark)
        report.drawString(margin, height - 125, display(proof["name"], 11, width - 2 * margin, "ReceiptSansBold"))
        report.setFont("ReceiptSans", 9)
        report.setFillColor(muted)
        verification = "Needs review" if payment.get("reviewRequired") or not payment.get("amount") else "Recorded"
        method = payment.get("method") or "Payment"
        page_number = f"  |  Original page {position}" if position else ""
        report.drawString(margin, height - 141, display(f"{method}  |  {verification}{page_number}", 9, width - 2 * margin))
        if image is None:
            report.drawString(margin, height - 175, "This attachment could not be rendered. Open the original in Billroom.")
        else:
            image.thumbnail((1700, 2000))
            picture = BytesIO()
            image.save(picture, format="JPEG", quality=90, optimize=True)
            zoom = min((width - 2 * margin) / image.width, (height - 216) / image.height)
            report.drawImage(ImageReader(picture), (width - image.width * zoom) / 2,
                             height - 162 - image.height * zoom, image.width * zoom, image.height * zoom)
        report.showPage()

    byte_count = page_count = 0
    for purchase, payment, proof in proofs:
        try:
            data, mime = load_proof(purchase["id"], proof["id"])
            byte_count += len(data)
            if byte_count > MAX_PROOF_BYTES:
                raise ExportError("The selected receipts are too large for one PDF. Select fewer purchases and try again.")
            if mime == "application/pdf":
                with closing(pdfium.PdfDocument(data)) as source:
                    length = len(source)
                    if not length:
                        proof_page(purchase, payment, proof)
                    if page_count + length > MAX_PROOF_PAGES:
                        raise ExportError("The selected receipts have too many pages for one PDF. Select fewer purchases and try again.")
                    page_count += length
                    for index in range(length):
                        with closing(source[index]) as original:
                            dimensions = original.get_size()
                            if min(dimensions) <= 0:
                                proof_page(purchase, payment, proof, position=index + 1)
                                continue
                            scale = min(2.5, 1900 / max(dimensions))
                            with closing(original.render(scale=scale)) as bitmap:
                                image = bitmap.to_pil().convert("RGB")
                                proof_page(purchase, payment, proof, image, index + 1)
            else:
                page_count += 1
                if page_count > MAX_PROOF_PAGES:
                    raise ExportError("The selected receipts have too many pages for one PDF. Select fewer purchases and try again.")
                with Image.open(BytesIO(data)) as source:
                    if source.width * source.height > 24_000_000:
                        proof_page(purchase, payment, proof)
                    else:
                        source.thumbnail((1700, 2000))
                        image = ImageOps.exif_transpose(source).convert("RGBA")
                        white = Image.new("RGB", image.size, "white")
                        white.paste(image, mask=image.getchannel("A"))
                        proof_page(purchase, payment, proof, white)
        except (pdfium.PdfiumError, OSError, ValueError, Image.DecompressionBombError):
            proof_page(purchase, payment, proof)
    report.save()
    return output.getvalue()
