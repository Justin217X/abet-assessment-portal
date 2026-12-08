"""Assemble an Instrument Report from generated pages and supplied evidence PDFs.

Order: PI, Rubric, optional assignment instructions, then each original student
submission followed by its feedback. The caller selects and validates evidence;
this module does not retrieve Canvas files or enforce a fixed number of examples.
"""

from io import BytesIO
from xml.sax.saxutils import escape

from pypdf import PdfReader, PdfWriter
from pypdf.errors import PdfReadError
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from .assignment_pdf import generate_assignment_pdf
from .pi_pdf import generate_pi_pdf
from .rubric_pdf import generate_rubric_pdf


def _feedback_pdf(label, feedback):
    """Render a separate feedback page for one student submission."""
    styles = getSampleStyleSheet()
    story = [
        Paragraph(f'Instructor Feedback - {escape(label)}', styles['Title']),
        Spacer(1, 16),
    ]
    feedback_text = feedback.strip() or 'No instructor feedback provided.'
    for line in feedback_text.splitlines():
        if line.strip():
            story.append(Paragraph(escape(line), styles['BodyText']))
            story.append(Spacer(1, 8))

    output = BytesIO()
    SimpleDocTemplate(output, pagesize=letter).build(story)
    return output.getvalue()


def _append_pdf(writer, pdf_bytes, context):
    """Append original PDF pages, rejecting missing, unreadable or empty PDFs."""
    if not isinstance(pdf_bytes, bytes) or not pdf_bytes:
        raise ValueError(f'{context}: PDF bytes are required.')
    try:
        reader = PdfReader(BytesIO(pdf_bytes), strict=True)
        if reader.is_encrypted:
            raise ValueError(f'{context}: encrypted PDFs are not supported.')
        if not reader.pages:
            raise ValueError(f'{context}: PDF has no pages.')
        for page in reader.pages:
            writer.add_page(page)
    except (PdfReadError, OSError, TypeError) as exc:
        raise ValueError(f'{context}: invalid or unreadable PDF.') from exc


def generate_combined_report(pi_data, rubric_data, assignment_data=None, evidence_sections=None):
    """Return a combined PDF with optional student submission PDFs and feedback.

    ``evidence_sections`` is an ordered sequence of dictionaries with:
    ``label`` (e.g. 'High'), ``pdf_bytes`` (original PDF), and ``feedback``.
    The caller decides which and how many evidence items are required.
    """
    if assignment_data is not None:
        if assignment_data['name'] != pi_data['assignment_title'] or assignment_data['name'] != rubric_data['assignment_title']:
            raise ValueError('Report sections refer to different assignments.')

    evidence_sections = list(evidence_sections) if evidence_sections is not None else []
    for index, item in enumerate(evidence_sections, 1):
        if not isinstance(item, dict):
            raise ValueError(f'Evidence {index}: expected a dictionary.')
        label = item.get('label')
        if not isinstance(label, str) or not label.strip():
            raise ValueError(f'Evidence {index}: a label is required.')
        if not isinstance(item.get('feedback', ''), str):
            raise ValueError(f'Evidence {index}: feedback must be text.')
        # Validate before writing any evidence or feedback into the report.
        pdf_bytes = item.get('pdf_bytes')
        if not isinstance(pdf_bytes, bytes) or not pdf_bytes:
            raise ValueError(f'Evidence {index}: PDF bytes are required.')

    writer = PdfWriter()
    _append_pdf(writer, generate_pi_pdf(pi_data), 'PI report')
    _append_pdf(writer, generate_rubric_pdf(rubric_data), 'Rubric report')
    if assignment_data is not None:
        _append_pdf(writer, generate_assignment_pdf(assignment_data['name'], assignment_data.get('description')), 'Assignment description')

    for index, item in enumerate(evidence_sections, 1):
        label = item['label'].strip()
        _append_pdf(writer, item['pdf_bytes'], f'Evidence {index} ({label})')
        _append_pdf(writer, _feedback_pdf(label, item.get('feedback', '')), f'Evidence {index} feedback')

    writer.add_metadata({'/Title': 'Instrument Report (Demo Assembly)'})
    result = BytesIO()
    writer.write(result)
    return result.getvalue()
