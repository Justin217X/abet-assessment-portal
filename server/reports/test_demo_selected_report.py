"""Selected-assessment Final Instrument Report demo integration checks."""

from io import BytesIO
from unittest.mock import patch

from django.test import TestCase, override_settings
from pypdf import PdfReader

from integrations.dashboard_data import load_dashboard_data
from .demo_selected_report import generate_selected_demo_report


@override_settings(DEBUG=True, PORTAL_DATA_PROVIDER='mock')
class SelectedDemoReportTests(TestCase):
    URL = '/api/demo/final-instrument-demo/'

    def selected_params(self):
        return {
            'assessment_id': 'assessment-2',
            'evidence_id': ['evidence-2-high', 'evidence-2-middle', 'evidence-2-low'],
        }

    def test_download_uses_selected_assessment_and_evidence(self):
        response = self.client.get(self.URL, self.selected_params())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/pdf')
        self.assertIn('fictional_', response['Content-Disposition'])
        reader = PdfReader(BytesIO(response.content))
        pages = [page.extract_text() or '' for page in reader.pages]
        text = '\n'.join(pages)
        self.assertIn('Demo Data Structures Assignment', text)
        self.assertNotIn('Final Project Submission', text)
        self.assertIn('Instructor Feedback - High', text)
        self.assertIn('Instructor Feedback - Middle', text)
        self.assertIn('Instructor Feedback - Low', text)
        self.assertLess(text.index('Instructor Feedback - High'), text.index('Instructor Feedback - Middle'))
        self.assertLess(text.index('Instructor Feedback - Middle'), text.index('Instructor Feedback - Low'))

    def test_selection_from_another_assessment_rejected(self):
        params = self.selected_params()
        params['evidence_id'][0] = 'evidence-3-high'
        self.assertEqual(self.client.get(self.URL, params).status_code, 400)

    def test_duplicate_or_missing_band_rejected(self):
        params = self.selected_params()
        params['evidence_id'][-1] = params['evidence_id'][0]
        self.assertEqual(self.client.get(self.URL, params).status_code, 400)
        params['evidence_id'] = params['evidence_id'][:2]
        self.assertEqual(self.client.get(self.URL, params).status_code, 400)

    def test_unknown_assessment_rejected(self):
        params = self.selected_params()
        params['assessment_id'] = 'not-an-assessment'
        self.assertEqual(self.client.get(self.URL, params).status_code, 400)

    def test_download_rejects_nonfictional_data(self):
        data = load_dashboard_data()
        data['metadata']['fictional'] = False
        with self.assertRaisesRegex(ValueError, 'fictional'):
            generate_selected_demo_report(data, **{
                'assessment_id': 'assessment-2',
                'evidence_ids': self.selected_params()['evidence_id'],
            })

    @override_settings(DEBUG=False)
    def test_only_available_in_debug(self):
        with patch('reports.views.load_dashboard_data') as loader:
            self.assertEqual(self.client.get(self.URL, self.selected_params()).status_code, 404)
            loader.assert_not_called()

    def test_no_real_dataset_fallback(self):
        with patch('reports.views.load_dashboard_data', return_value={'metadata': {'fictional': False}}):
            self.assertEqual(self.client.get(self.URL, self.selected_params()).status_code, 404)
