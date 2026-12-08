/**
 * File: CoordinatorOverview.tsx
 * Purpose: Summarizes assessment work and opens the existing Coordinator workflows.
 * !!! Demo records are fictional; production identity and permissions remain pending. [SD]
 *
 * Summary cards and task buttons open the matching records.
 * The calendar shows dated work; activity expands below the work list.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { PortalIcon } from "./PortalIcon"
import { PendingAction } from "./PendingAction"
import { RecentActivity } from "./RecentActivity"
import { FacultyDeadlineCalendar } from "./FacultyDeadlineCalendar"

type Props = { onCreateSchedule: () => void; onAssignWork: () => void; onOpenProgress: (id?: string) => void; onOpenReviews: (id?: string) => void; onOpenSchedules: () => void; onOpenCoverage: (semesterId: string) => void; onOpenImprovements: (semesterId: string) => void; onOpenDocuments: () => void; onOpenSummary: (kind: "assigned" | "ready" | "complete" | "reviews", semesterId: string) => void }
export function CoordinatorOverview({ onCreateSchedule, onAssignWork, onOpenProgress, onOpenReviews, onOpenSchedules, onOpenCoverage, onOpenImprovements, onOpenDocuments, onOpenSummary }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [semester, setSemester] = useState("")
    const [search, setSearch] = useState("")
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load Coordinator records.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading Coordinator records...</p>
    const assessments = data.assessments.filter((row) => !semester || row.semester_id === semester)
    const complete = assessments.filter((row) => ["submitted", "archived"].includes(row.status)).length
    const percentage = assessments.length ? Math.round(complete / assessments.length * 100) : 0
    const reviews = data.peer_reviews.filter((row) => assessments.some((task) => task.id === row.assessment_id))
    const pendingReviews = reviews.filter((row) => row.status !== "completed").length
    const pending = assessments.filter((row) => !["submitted", "archived"].includes(row.status)).sort((a, b) => a.due_on.localeCompare(b.due_on))
    // This is the existing task-level missing-report check, not a full ABET coverage measure.
    const reportGaps = assessments.filter((row) => !data.reports.some((report) => report.assessment_id === row.id)).length
    const actions = data.improvement_actions.filter((action) => !semester || assessments.some((task) => data.reports.some((report) => report.id === action.report_id && report.assessment_id === task.id)))
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    const overdue = pending.filter((row) => row.due_on < today).length
    const title = (row: typeof assessments[number]) => row.task_title ?? data.assignment_versions.find((version) => version.id === row.assignment_version_id)?.payload.name ?? "Untitled assessment"
    const course = (id: string) => data.courses.find((row) => row.id === id)?.course_code ?? "Unknown course"
    const faculty = (id: string) => data.users.find((row) => row.id === id)?.name ?? "Unassigned"
    const visible = pending.filter((row) => `${title(row)} ${course(row.course_id)} ${faculty(row.faculty_id)} ${row.status}`.toLowerCase().includes(search.trim().toLowerCase()))
    const shortDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    // Each entry keeps its own source type; saved schedule dates are not invented calendar events.
    const calendarEntries = [
        ...pending.map((row) => ({ id: `assessment:${row.id}`, title: title(row), course: course(row.course_id), date: row.due_on, due: shortDate(row.due_on), context: `Assessment / ${course(row.course_id)} / ${faculty(row.faculty_id)}` })),
        ...reviews.filter((row) => row.status !== "completed").map((row) => {
            const task = assessments.find((assessment) => assessment.id === row.assessment_id)!
            return { id: `review:${row.id}`, title: `Peer review: ${title(task)}`, course: course(task.course_id), date: row.due_on, due: shortDate(row.due_on), context: `Peer review / ${course(task.course_id)} / ${faculty(row.reviewer_id)}` }
        }),
        ...data.schedules.filter((row) => !semester || row.semester_id === semester).map((row) => ({ id: `schedule:${row.id}`, title: row.title, course: row.program_id, date: row.due_on, due: shortDate(row.due_on), context: `Schedule / ${row.program_id} / ${faculty(row.owner_id)}` })),
    ].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    return <div className="coordinator-overview">
        <div className="coordinator-overview-toolbar"><label>Semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{data.semesters.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label><div><button type="button" onClick={onCreateSchedule}><PortalIcon name="calendar-days" />Create schedule</button><button type="button" onClick={onAssignWork}><PortalIcon name="clipboard-list" />Assign work</button></div></div>
        <div className="coordinator-metrics" aria-label="Coordinator summary">{[
            { label: "Assigned assessments", count: assessments.length, icon: "clipboard-list", tone: "blue" },
            { label: "Ready for review", count: assessments.filter((row) => row.status === "ready_for_review").length, icon: "file-text", tone: "amber" },
            { label: "Submitted / archived", count: complete, icon: "circle-check", tone: "teal" },
            { label: "Pending peer reviews", count: pendingReviews, icon: "users", tone: "violet" },
        ].map((item) => <button type="button" key={item.label} aria-label={`View ${item.label.toLowerCase()}`} onClick={() => onOpenSummary(item.tone === "amber" ? "ready" : item.tone === "teal" ? "complete" : item.tone === "violet" ? "reviews" : "assigned", semester)} className={`coordinator-metric coordinator-metric-${item.tone}`}>
            {item.tone === "teal" ? <div className="coordinator-ring" role="progressbar" aria-label="Assessment collection progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={assessments.length ? percentage : undefined} aria-valuetext={`${complete} of ${assessments.length} submitted or archived`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" className="coordinator-ring-track" /><circle cx="22" cy="22" r="18" className="coordinator-ring-value" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{assessments.length ? `${percentage}%` : "--"}</span></div> : <span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div>
        </button>)}</div>
        <div className="coordinator-program-checks" aria-label="Program review shortcuts"><button type="button" onClick={() => onOpenCoverage(semester)} title="Assessments without a saved report record; not a full accreditation coverage evaluation."><PortalIcon name="circle-exclamation-point" /><strong>{reportGaps}</strong> report gaps</button><button type="button" onClick={() => onOpenImprovements(semester)}><PortalIcon name="clipboard-list" /><strong>{actions.length}</strong> improvement actions</button><button type="button" onClick={onOpenDocuments}><PortalIcon name="file-text" />Supporting documents <span>pending</span></button></div>
        <div className="coordinator-overview-grid">
            <div className="coordinator-overview-main"><section className="coordinator-work-panel"><header><h3><PortalIcon name="bell" />Needs attention</h3><span>{visible.length} of {pending.length} tasks / {overdue} overdue</span></header><label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">Search Coordinator tasks</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Course, assignment, faculty or status" /></label>
                <div className="coordinator-work-list" role="region" aria-label="Coordinator assessment work" tabIndex={0}>{visible.map((row) => <article key={row.id}><div><h4>{title(row)}</h4><p>{course(row.course_id)} / {faculty(row.faculty_id)}</p></div><span className={`coordinator-work-status ${row.status === "ready_for_review" ? "coordinator-work-ready" : ""}`}>{row.status.replaceAll("_", " ")}</span><time dateTime={row.due_on} className={row.due_on < today ? "coordinator-overdue-date" : ""}>Due {row.due_on}{row.due_on < today ? " / Overdue" : ""}</time><div className="coordinator-task-actions"><button type="button" aria-label={`View task: ${title(row)}`} onClick={() => onOpenProgress(row.id)}>View task</button><PendingAction label="Update assignment" /><PendingAction label="Send reminder" />{row.status === "ready_for_review" && <PendingAction label="Assign reviewer" />}</div></article>)}{!visible.length && <p role="status" className="coordinator-empty">{pending.length ? "No tasks match your search." : "No unfinished assessments for this semester."}</p>}</div><footer><button type="button" onClick={() => onOpenProgress()}>View assessment progress</button></footer>
            </section><details className="coordinator-activity"><summary><PortalIcon name="clock" />Recent activity<PortalIcon name="chevron-down" /></summary><RecentActivity role="coordinator" data={data} /></details></div>
            <aside className="coordinator-overview-aside"><FacultyDeadlineCalendar key={semester} heading="Calendar & deadlines" tasks={calendarEntries} onOpenReport={(id) => { if (id.startsWith("review:")) onOpenReviews(id.slice(7)); else if (id.startsWith("schedule:")) onOpenSchedules(); else onOpenProgress(id.slice(11)) }} onViewAll={onOpenSchedules} /></aside>
        </div>
        <p className="coordinator-overview-notice">AI-generated mock data. Schedules, assignments and review saves use the local Django demo. Live university connections and production access controls are pending.</p>
    </div>
}
