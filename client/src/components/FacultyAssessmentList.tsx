/**
 * File: FacultyAssessmentList.tsx
 * Purpose: Displays assigned work with search, due dates and report links.
 * The parent workflow keeps the existing record loading and report selection.
 *
 * Summary buttons filter this list. The parent keeps the chosen filter
 * when Faculty opens a report and returns to assigned work.
 */
import type { PortalData } from "../api/portalData"
import { PortalIcon } from "./PortalIcon"

type Props = {
    data: PortalData
    assessments: PortalData["assessments"]
    search: string
    onSearch: (value: string) => void
    onSelect: (id: string) => void
    summaryFilter: string
    onSummaryFilter: (value: string) => void
}
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

export function FacultyAssessmentList({ data, assessments, search, onSearch, onSelect, summaryFilter, onSummaryFilter }: Props) {
    const shown = assessments.filter((row) => summaryFilter === "all" || (summaryFilter === "ready" ? row.status === "ready_for_review" : summaryFilter === "complete" ? ["submitted", "archived"].includes(row.status) : ["draft", "revision_draft"].includes(row.status)))
    const complete = assessments.filter((row) => ["submitted", "archived"].includes(row.status)).length
    const percentage = assessments.length ? Math.round(complete / assessments.length * 100) : 0
    const summaries = [
        { label: "Shown assessments", value: assessments.length, icon: "clipboard-list", tone: "blue" },
        { label: "Ready for review", value: assessments.filter((row) => row.status === "ready_for_review").length, icon: "file-text", tone: "amber" },
        { label: "Submitted / archived", value: complete, icon: "circle-check", tone: "teal" },
        { label: "Drafts / revisions", value: assessments.filter((row) => ["draft", "revision_draft"].includes(row.status)).length, icon: "file-text", tone: "violet" },
    ]
    return <section className="faculty-assignment-list" aria-label="Choose an assessment">
        <div className="faculty-summary-grid" aria-label="Shown assessment summary">{summaries.map((item) => <button type="button" key={item.label} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summaryFilter === (item.tone === "blue" ? "all" : item.tone === "amber" ? "ready" : item.tone === "teal" ? "complete" : "draft")} onClick={() => onSummaryFilter(item.tone === "blue" ? "all" : item.tone === "amber" ? "ready" : item.tone === "teal" ? "complete" : "draft")} className={`faculty-summary-card faculty-summary-${item.tone}`}>
            {item.tone === "teal" ? <div className="faculty-progress-ring" role="progressbar" aria-label="Shown assessment completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={assessments.length ? percentage : undefined} aria-valuetext={assessments.length ? `${complete} of ${assessments.length} submitted or archived` : "No matching assessments"}>
                <svg viewBox="0 0 44 44" aria-hidden="true"><circle className="faculty-ring-track" cx="22" cy="22" r="18" /><circle className="faculty-ring-value" cx="22" cy="22" r="18" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{assessments.length ? `${percentage}%` : "--"}</span>
            </div> : <span className="faculty-summary-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.value}</strong><span className="faculty-metric-label">{item.label}</span></div>
        </button>)}</div>
        <section className="faculty-assignment-panel" aria-label="Assigned work">
            <header className="faculty-assignment-heading"><h3><PortalIcon name="clipboard-list" />Assigned work</h3><span>{shown.length} of {assessments.length} assessments</span></header>
            <div className="faculty-assignment-tools"><label className="faculty-list-search"><PortalIcon name="search" /><span className="sr-only">Search your assessments</span><input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search by course or assignment" /></label>{summaryFilter !== "all" ? <div className="faculty-summary-filter-note"><span>Summary filter: {summaryFilter === "ready" ? "Ready for review" : summaryFilter === "complete" ? "Submitted or archived" : "Drafts and revisions"}</span><button type="button" onClick={() => onSummaryFilter("all")}>Clear summary filter</button></div> : <p>Choose an assignment to review its report.</p>}</div>
            <ul className="faculty-assignment-records" aria-label="Assessment records" tabIndex={0}>{shown.map((row) => {
                const course = data.courses.find((item) => item.id === row.course_id)
                const title = row.task_title ?? data.assignment_versions.find((version) => version.id === row.assignment_version_id)?.payload.name ?? "Untitled assessment"
                const semester = data.semesters.find((item) => item.id === row.semester_id)?.label
                const tone = ["submitted", "archived"].includes(row.status) ? "complete" : row.status === "ready_for_review" ? "ready" : row.status === "revision_draft" ? "revision" : row.status === "draft" ? "draft" : "waiting"
                return <li key={row.id} className="faculty-assignment-card">
                    <div className="faculty-assignment-card-top"><span><PortalIcon name="graduation-cap" />{course?.course_code}</span><span className={`faculty-assignment-status faculty-assignment-status-${tone}`}>{row.status.replaceAll("_", " ")}</span></div>
                    <div className="faculty-assignment-card-content"><h4>{title}</h4><p>{semester}</p><div className="faculty-assignment-card-footer"><p><PortalIcon name="calendar-days" /><span>Due <time dateTime={row.due_on}>{dateFormat.format(new Date(`${row.due_on}T12:00:00Z`))}</time></span></p><button type="button" onClick={() => onSelect(row.id)} aria-label={`Review report: ${title}`}><PortalIcon name="file-text" />Review report</button></div></div>
                </li>
            })}</ul>
            {!shown.length && <p role="status" className="faculty-panel-empty">{summaryFilter === "all" ? "No assessments match your search." : "No assessments match this summary filter and search."}</p>}
        </section>
    </section>
}
