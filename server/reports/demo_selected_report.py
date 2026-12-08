"""Prepare a fictional Final Instrument Report from the active Faculty selection.

The demo uses the selected assessment's saved fixture version and existing mock
student-work renderer. It does NOT retrieve original Canvas attachments.
"""

from types import SimpleNamespace

from integrations.evidence_pdf import generate_evidence_pdf
from integrations.rubric_preview import build_rubric_preview

from .final_pdf import generate_combined_report


DEMO_BANDS = ('high', 'middle', 'low')


def generate_selected_demo_report(data, assessment_id, evidence_ids, explanation=None):
    """Return a PDF for one assessment and exactly three selected mock examples.

    This three-example requirement applies to this demo adapter only. The PDF
    assembler supports any number of evidence sections.
    """
    if not data.get('metadata', {}).get('fictional'):
        raise ValueError('Only fictional demo records can be used.')

    assessment = next((a for a in data['assessments'] if a['id'] == assessment_id), None)
    if assessment is None:
        raise ValueError('Assessment not found.')
    version = next((v for v in data['assignment_versions'] if v['id'] == assessment['assignment_version_id']), None)
    course = next((c for c in data['courses'] if c['id'] == assessment['course_id']), None)
    group = next((g for g in data['student_groups'] if g['id'] == assessment['student_group_id']), None)
    indicator = next((p for p in data['indicators'] if p['id'] == assessment['indicator_id']), None)
    if not all((version, course, group, indicator)):
        raise ValueError('Required report records are missing.')
    payload = version['payload']
    if version['assignment_id'] != assessment['assignment_id'] or not payload.get('use_rubric_for_grading'):
        raise ValueError('The selected assignment version has no grading rubric.')
    criterion = next((c for c in payload.get('rubric', []) if c['id'] == assessment['criterion_id']), None)
    statistics = data.get('statistics', {}).get(assessment_id)
    if criterion is None or not statistics or not statistics.get('total_students'):
        raise ValueError('Assessment PI results are not ready.')

    if len(evidence_ids) != 3 or len(set(evidence_ids)) != 3:
        raise ValueError('Select one High, Middle, and Low mock example.')
    selected = [e for e in data['evidence'] if e['id'] in evidence_ids]
    if len(selected) != 3 or any(e['assessment_id'] != assessment_id or not e.get('eligible') for e in selected):
        raise ValueError('Selected evidence must be eligible and belong to this assessment.')
    if sorted(e['band'] for e in selected) != sorted(DEMO_BANDS):
        raise ValueError('Select one High, Middle, and Low mock example.')

    if explanation is None:
        explanation = assessment.get('faculty_explanation', '')
    if not isinstance(explanation, str) or len(explanation) > 10000:
        raise ValueError('Faculty explanation is invalid or too long.')

    program = next((p for p in data['programs'] if p['id'] == group['program_id']), None)
    faculty = next((u for u in data['users'] if u['id'] == assessment['faculty_id']), None)
    sections = [s['section_code'] for s in data['sections'] if s['course_id'] == course['id']]
    shared = {
        'program': {'code': program['id'] if program else group['program_id']},
        'course': course,
        'section': ', '.join(sections) if sections else 'Not specified',
        'instructor': faculty['name'] if faculty else 'Not specified',
        'assignment_title': payload['name'],
    }
    pi_data = {
        **shared,
        'performance_indicator': indicator,
        'statistics': statistics,
        'instructor_comments': explanation,
    }
    preview = build_rubric_preview(SimpleNamespace(
        title=payload['name'], source_revision=SimpleNamespace(payload=payload)
    ))
    rubric_data = {
        **shared,
        'criteria': preview['criteria'],
        'total_points': (payload.get('rubric_settings') or {}).get('points_possible')
        or sum(c['points'] for c in payload['rubric']),
        'performance_indicators': [indicator],
    }
    by_band = {e['band']: e for e in selected}
    evidence_sections = [
        {
            'label': band.title() + ' (fictional preview)',
            'pdf_bytes': generate_evidence_pdf(data, by_band[band], include_feedback=False),
            'feedback': by_band[band].get('instructor_feedback') or '',
        }
        for band in DEMO_BANDS
    ]
    return generate_combined_report(pi_data, rubric_data, payload, evidence_sections)
