"""Tests for assembling original PDF evidence and separate feedback pages."""

from io import BytesIO

from django.test import SimpleTestCase
from pypdf import PdfReader
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from .demo_data import load_demo_pi_report, load_demo_rubric_report, load_fixture
from .final_pdf import generate_combined_report


def make_original_pdf(text, pages=1):
    """Synthetic student PDF, not a copied or generated mock-evidence preview."""
    output = BytesIO()
    document = canvas.Canvas(output, pagesize=letter)
    for index in range(pages):
        document.drawString(72, 700, f'{text} page {index + 1}')
        document.showPage()
    document.save()
    return output.getvalue()


class EvidenceAssemblyTests(SimpleTestCase):
    def setUp(self):
        self.pi = load_demo_pi_report()
        self.rubric = load_demo_rubric_report()
        self.assignment = load_fixture('canvas_assignment_with_rubric.json')

    def build(self, evidence):
        return PdfReader(BytesIO(generate_combined_report(
            self.pi, self.rubric, self.assignment, evidence,
        )))

    def test_three_pdfs_preserve_pages_and_feedback_order(self):
        evidence = [
            {'label': 'High', 'pdf_bytes': make_original_pdf('HIGH ORIGINAL', pages=2), 'feedback': 'High feedback'},
            {'label': 'Middle', 'pdf_bytes': make_original_pdf('MIDDLE ORIGINAL'), 'feedback': 'Middle feedback'},
            {'label': 'Low', 'pdf_bytes': make_original_pdf('LOW ORIGINAL'), 'feedback': 'Low feedback'},
        ]
        reader = self.build(evidence)
        self.assertEqual(len(reader.pages), 10)  # 3 base + (2+1) + (1+1) + (1+1)
        texts = [page.extract_text() for page in reader.pages]
        self.assertIn('Assignment Description', texts[2])
        self.assertIn('HIGH ORIGINAL page 1', texts[3])
        self.assertIn('HIGH ORIGINAL page 2', texts[4])
        self.assertIn('High feedback', texts[5])
        self.assertIn('MIDDLE ORIGINAL', texts[6])
        self.assertIn('Middle feedback', texts[7])
        self.assertIn('LOW ORIGINAL', texts[8])
        self.assertIn('Low feedback', texts[9])

    def test_no_evidence_still_works_for_existing_demo(self):
        self.assertEqual(len(self.build([]).pages), 3)

    def test_one_evidence_allowed_by_assembler(self):
        reader = self.build([{'label': 'High', 'pdf_bytes': make_original_pdf('ONE'), 'feedback': ''}])
        self.assertEqual(len(reader.pages), 5)
        self.assertIn('No instructor feedback provided.', reader.pages[4].extract_text())

    def test_missing_pdf_rejected(self):
        with self.assertRaisesRegex(ValueError, 'PDF bytes are required'):
            self.build([{'label': 'High', 'pdf_bytes': None, 'feedback': 'Comment'}])

    def test_invalid_pdf_rejected(self):
        with self.assertRaisesRegex(ValueError, 'invalid or unreadable PDF'):
            self.build([{'label': 'High', 'pdf_bytes': b'not a pdf', 'feedback': 'Comment'}])

    def test_missing_label_rejected(self):
        with self.assertRaisesRegex(ValueError, 'label is required'):
            self.build([{'label': '', 'pdf_bytes': make_original_pdf('ONE'), 'feedback': ''}])
