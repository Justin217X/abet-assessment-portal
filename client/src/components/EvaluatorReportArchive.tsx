/**
 * File: EvaluatorReportArchive.tsx
 * Purpose: Opens one list of released historical PDFs and mock report records.
 * !!! Real Evaluator sign-in and server permissions remain pending. [SD]
 */
import { EvaluatorRecordsPage } from "./EvaluatorRecordsPage"
export function EvaluatorReportArchive({ initialSelectedId = "" }: { initialSelectedId?: string }) {
    return <EvaluatorRecordsPage view="reports" initialSelectedId={initialSelectedId} />
}
