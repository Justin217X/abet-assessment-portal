"""Focused tests for standalone assignment-description PDF rendering."""

from io import BytesIO

from django.test import SimpleTestCase
from pypdf import PdfReader

from .assignment_pdf import generate_assignment_pdf
from .demo_data import load_fixture


class AssignmentPDFTests(SimpleTestCase):
    def test_fixture_description_is_rendered(self):
        assignment = load_fixture('canvas_assignment_with_rubric.json')
        pdf = generate_assignment_pdf(assignment['name'], assignment['description'])
        self.assertTrue(pdf.startswith(b'%PDF-'))
        text = '\n'.join(page.extract_text() for page in PdfReader(BytesIO(pdf)).pages)
        self.assertIn('Final Project Submission', text)
        self.assertIn('campus-event planning application', text)
        self.assertNotIn('<p>', text)

    def test_html_formatting_and_unsafe_tags(self):
        pdf = generate_assignment_pdf(
            'Instructions & Tasks',
            '<h2>Steps</h2><p>Read <strong>carefully</strong> &amp; submit.</p>'
            '<ul><li>First task</li><li>Second task</li></ul>'
            '<script>secret_script()</script><style>secret_style</style>',
        )
        text = '\n'.join(page.extract_text() for page in PdfReader(BytesIO(pdf)).pages)
        for expected in ['Instructions & Tasks', 'Steps', 'carefully', 'First task', 'Second task']:
            self.assertIn(expected, text)
        self.assertNotIn('secret_script', text)
        self.assertNotIn('secret_style', text)

    def test_missing_description_is_explicit(self):
        pdf = generate_assignment_pdf('Example', None)
        text = PdfReader(BytesIO(pdf)).pages[0].extract_text()
        self.assertIn('No assignment description provided.', text)

    def test_blank_title_is_rejected(self):
        with self.assertRaises(ValueError):
            generate_assignment_pdf('   ', '<p>Hello</p>')
