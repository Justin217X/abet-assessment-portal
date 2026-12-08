# ABET Accreditation Automation Portal

A capstone project by Team 18, SWENG 480, Penn State Behrend

## Project Overview

The proposed portal will help Faculty and ABET coordinators prepare, review,
and organize assessment reports with less repeated manual work.

It will support retrieving assessment information from Canvas, selecting
student evidence, preparing report packets, coordinating peer reviews,
and maintaining historical assessment records.

Faculty remain responsible for academic judgements. Penn State remains responsible
for preparing the complete Self-Study Report and submitting official accreditation
documents to ABET.

## Current Status

The project is currently in development. The React frontend and Django backend have been established, and several features are available for testing using fictional assessment data.

The Faculty and Coordinator dashboards support assessment navigation, report preparation, and other demonstration workflows. The backend also supports PDF generation for Performance Indicator Reports, Rubric Reports, and combined Final Instrument Reports.

The demo Final Instrument Report generator combines PI results, rubric information, assignment descriptions, and selected student-work examples with instructor feedback into one downloadable PDF.

These features are still under development. The reporting demonstration uses fictional data and generated student-work previews rather than original Canvas submissions. Live Canvas integration and other planned functionality remain incomplete.

## Main Users

- Faculty: Prepare assessment reports and complete assigned peer reviews.
- ABET Coordinator: Organize assessment work, monitor, progress, and record findings and improvement actions.
- ABET Evaluator: Review authorized assessment reports and supporting evidence.
- System Administrator: Manage portal access, application settings, and technical issues.

## Main Features

- Retrieve permitted assignments, rubric, score, submission, and feedback information from Canvas.
- Import CSV or Excel roster and confirm which students belong in an assessment.
- Reuse mappings between assignments, rubric criteria, performance indicators, and student outcomes.
- Suggest student evidence near the highest, middle, and lowest scores for faculty review.
- Prepare Rubric Reports, PI Reports, and Final Instrument Report packets.
- Save drafts, check missing materials, and preview reports.
- Support assessment assignments, peer review, and report revisions.
- Preserve earlier submitted report versions.
- Restrict access according to assigned roles and permissions.

## Technology Stack

| Technology                                | Purpose                           |
| ----------------------------------------- | --------------------------------- |
| Python and Django                         | Backend application               |
| React, TypeScript, Vite, and Tailwind CSS | Browser interface                 |
| PostgreSQL                                | Database                          |
| Postman                                   | API testing                       |
| Git and GitHub                            | Version control and collaboration |
| ReportLab                                 | PDF report generation             |
| pypdf                                     | PDF assembly and merging          |

## Requirements and Documentation

The current project report is maintained in team's Microsoft Teams files.

- Appendix A: Glossary and user groups.
- Appendix U: Use cases describing user task and expected portal responses.
- Appendix R: Requirements, details worksheets, and traceability mappings.
- System diagrams: Use case and architectural diagrams.

Development tasks and test should reference the applicable requirements or use-case identifiers, such as UF-1, SF-1, SNF-9, or UC-01-01.

## Project Documentation

- [Sponsor Documents and Sample Reports](https://pennstateoffice365.sharepoint.com/:f:/r/sites/Team18SWENG480/Shared%20Documents/General/Project%20Background%20and%20Examples?d=wfa510341ac2a45688391d055709d36b0&csf=1&web=1&e=6hrdTa)
- [Project Report Versions](https://pennstateoffice365.sharepoint.com/:f:/r/sites/Team18SWENG480/Shared%20Documents/General/Project%20Reports%20versions?d=wa5817f134cb143a3b59c4810d208f6a9&csf=1&web=1&e=aLvBqL)
- [Project Appendix](https://pennstateoffice365.sharepoint.com/:f:/r/sites/Team18SWENG480/Shared%20Documents/General/Project%20Reports%20versions/Appendix?d=wa69e41ea57754086a971f65cb7bc0b93&csf=1&web=1&e=3bW4Bp)

## Development Setup

The repository contains a React frontend and a Django backend.

### Testing

Backend tests can be run from the repository root:

```bash
python server/manage.py test academics integrations reports --settings=config.test_settings
```

Frontend checks can be run from `client/`:

```bash
npm run lint
npm run build
```

The demo Final Instrument Report can be tested through the Faculty dashboard by selecting an assessment, confirming the student group, choosing student evidence, and generating the combined PDF.

This workflow currently uses fictional assessment data and is intended for development and demonstration purposes.

### Frontend

The frontend is located in `client/` and uses React,
TypeScript, Vite, and Tailwind CSS.

To install and run the frontend:

```bash
cd client
npm ci
npm run dev
```

The frontend is typically available at:

http://localhost:5173/

See [Frontend Setup](client/README.md) for additional
installation, build, and development instructions.

### Backend

The backend is located in `server/` and uses Django
and PostgreSQL.

See [Backend Setup](server/README.md) for database
configuration, dependency installation, and instructions
for running the server.

### Temporary Wireframes

The `wireframes/` directory contains temporary HTML/CSS
dashboard prototypes for discussing layouts, navigation,
and proposed features.

These wireframes are separate from the React application
and are not connected to Django, authentication, Canvas,
or the database.

## Team Collaboration

- Review the relevant requirements before starting a feature.
- Include relevant requirement IDs from appendixes.
- Keep requirements, diagrams, implementation, and test consistent
- Discuss changes with the team so everyone understands the project's progress.

## Team Members

- Justin Joshua Hued
- Cali Sampsell
- Sheila Demonteverde
- Dorian Jacob Fulton
