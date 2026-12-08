/**
 * File: MyAssessmentsPage.tsx
 * Purpose: Lists assigned assessments and opens the chosen report.
 *
 * !!! This page opens the assessment-selection view in AssessmentWorkflowPage.tsx. [SD]
 *
 * !!! TODO:
 * - AssessmentWorkflowPage.tsx and Django: Load tasks assigned to the signed-in user.
 * - Keep course, assignment, due date, and status visible in the list.
 * - Keep the selected assessment when opening report review or its roster.
 * [SD]
 */

import { AssessmentWorkflowPage } from "./AssessmentWorkflowPage"

export function MyAssessmentsPage({ onOpenRoster, initialStatuses = [], initialSemesterId = "" }: { onOpenRoster?: (assessmentId: string) => void; initialStatuses?: string[]; initialSemesterId?: string }) {

    // Reuse the shared page so its loading and saving code stay in one place.
    return <AssessmentWorkflowPage chooseAssessment onOpenRoster={onOpenRoster} initialStatuses={initialStatuses} initialSemesterId={initialSemesterId} />
}
