/**
 * File: CoordinatorAssessmentProgressPage.tsx
 * Purpose: Opens the assessment-only view of the shared Coordinator work browser.
 * Dashboard semester, status and selected-record links are preserved.
 */
import { CoordinatorSchedulesPage } from "./CoordinatorSchedulesPage"

type Props = { onCreateSchedule: () => void; onAssignWork: () => void; initialSelectedId?: string; initialSemesterId?: string; initialStatuses?: string[] }
export function CoordinatorAssessmentProgressPage(props: Props) {
    return <CoordinatorSchedulesPage {...props} view="progress" />
}
