"""
File: views.py
Purpose: Handles assessment report previews and PDF download requests.
"""

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.http import Http404, HttpResponse, JsonResponse
from django.views.decorators.http import require_GET

from .demo_data import load_demo_pi_report, load_demo_rubric_report, load_fixture
from .final_pdf import generate_combined_report
from .demo_selected_report import generate_selected_demo_report
from integrations.dashboard_data import load_dashboard_data
from .pi_pdf import generate_pi_pdf
from .rubric_pdf import generate_rubric_pdf


@require_GET
def demo_rubric_report(request):
    """Generate and download the fictional Rubric Report."""

    # Restrict demo endpoints to development mode. [JH]
    if not settings.DEBUG:
        raise Http404

    data = load_demo_rubric_report()
    pdf = generate_rubric_pdf(data)

    response = HttpResponse(pdf, content_type='application/pdf')

    # Content-Disposition tells the browser to download the PDF. [JH]
    response['Content-Disposition'] = (
        'attachment; filename="rubric_report.pdf"'
    )

    return response


@require_GET
def demo_pi_report(request):
    """Generate and download the fictional PI Report."""

    if not settings.DEBUG:
        raise Http404

    data = load_demo_pi_report()
    pdf = generate_pi_pdf(data)

    response = HttpResponse(pdf, content_type='application/pdf')
    response['Content-Disposition'] = (
        'attachment; filename="pi_report.pdf"'
    )

    return response


@require_GET
def demo_pi_preview(request):
    """Return fictional PI Report data for the frontend preview."""

    if not settings.DEBUG:
        raise Http404

    return JsonResponse(load_demo_pi_report())


@require_GET
def demo_combined_report(request):
    """Download PI, Rubric, and assignment description from demo fixtures.

    Development-only proof of assembly; NOT a completed Final Instrument Report.
    It does not include student evidence or a selected Faculty assessment.
    """
    if not settings.DEBUG:
        raise Http404

    pdf = generate_combined_report(
        load_demo_pi_report(),
        load_demo_rubric_report(),
        load_fixture('canvas_assignment_with_rubric.json'),
    )
    response = HttpResponse(pdf, content_type='application/pdf')
    response['Content-Disposition'] = (
        'attachment; filename="demo_instrument_pi_rubric_assignment.pdf"'
    )
    response['Cache-Control'] = 'private, no-store'
    return response


@require_GET
def demo_selected_final_report(request):
    """Download a DEMO report using the selected assessment and mock evidence IDs."""
    if not settings.DEBUG:
        raise Http404
    try:
        data = load_dashboard_data()
    except ImproperlyConfigured as error:
        return JsonResponse({'error': str(error)}, status=503)
    if not data.get('metadata', {}).get('fictional'):
        raise Http404
    try:
        pdf = generate_selected_demo_report(
            data,
            request.GET.get('assessment_id', ''),
            request.GET.getlist('evidence_id'),
            request.GET.get('explanation'),
        )
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)
    response = HttpResponse(pdf, content_type='application/pdf')
    response['Content-Disposition'] = 'attachment; filename="fictional_final_instrument_report_demo.pdf"'
    response['Cache-Control'] = 'private, no-store'
    return response
