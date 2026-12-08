/**
 * File: ReportPreparationPage.tsx
 * Purpose: Opens the shared Final Instrument Report workflow.
 *
 * !!! This file opens AssessmentWorkflowPage.tsx for the chosen assessment. [SD]
 *
 * !!! TODO:
 * - Keep the selected assessment ID when opening the reporting page.
 * - Connect report saving, PDF generation, submission, and archiving in AssessmentWorkflowPage.tsx and Django.
 * - Do not add a second copy of the report form in this file.
 * [SD]
 */

import { AssessmentWorkflowPage } from "./AssessmentWorkflowPage"

export function ReportPreparationPage({ initialAssessmentId = "", onOpenRoster }: { initialAssessmentId?: string; onOpenRoster?: (assessmentId: string) => void }) {

    // Reuse the shared page so its loading and saving code stay in one place.
    return <AssessmentWorkflowPage initialAssessmentId={initialAssessmentId} onOpenRoster={onOpenRoster} />
}
