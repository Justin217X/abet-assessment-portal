"""
File: urls.py
Purpose: Maps report preview and PDF download URLs to their views.
"""

from django.urls import path

from . import views


urlpatterns = [
    path('final-instrument-demo/', views.demo_selected_final_report, name='demo-selected-final-instrument-report'),
    path(
        'combined-report/',
        views.demo_combined_report,
        name='demo-combined-report',
    ),
    path(
        'rubric-report/',
        views.demo_rubric_report,
        name='demo-rubric-report',
    ),
    path(
        'pi-report/',
        views.demo_pi_report,
        name='demo-pi-report',
    ),
    path(
        'pi-preview/',
        views.demo_pi_preview,
        name='demo-pi-preview',
    ),
]
