/**
 * File: CoordinatorSchedulesPage.tsx
 * Purpose: Shares the Coordinator schedule/task list and assessment progress layout.
 * !!! Editing existing records and sending reminders are not connected yet. [SD]
 *
 * Coverage gaps shows tasks without a saved report record.
 * Summary buttons filter the list; counts follow the current search and filters.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { CourseFilters } from "./CourseFilters"
import { PendingAction } from "./PendingAction"
import { PortalIcon } from "./PortalIcon"

type Props = { onCreateSchedule: () => void; onAssignWork: () => void; initialSelectedId?: string; initialSemesterId?: string; view?: "schedules" | "progress" | "coverage"; initialStatuses?: string[] }
type Row = { id: string; kind: "task" | "schedule"; title: string; semesterId: string; semester: string; course: string; campus: string; owner: string; date: string; status: string; complete: boolean; details: string[] }
export function CoordinatorSchedulesPage({ onCreateSchedule, onAssignWork, initialSelectedId = "", initialSemesterId = "", view = "schedules", initialStatuses = [] }: Props) {
    const isCoverage = view === "coverage"
    const isProgress = view !== "schedules"
    const [dashboardStatuses, setDashboardStatuses] = useState(initialStatuses)
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [search, setSearch] = useState("")
    const [semester, setSemester] = useState(initialSemesterId)
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    const [summary, setSummary] = useState("all")
    const [selection, setSelection] = useState(initialSelectedId)
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load schedules and tasks.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading schedules and tasks...</p>
    const person = (id: string) => data.users.find((row) => row.id === id)?.name ?? "Unassigned"
    const term = (id: string) => data.semesters.find((row) => row.id === id)?.label ?? id
    const rows: Row[] = data.assessments.filter((row) => !isCoverage || !data.reports.some((report) => report.assessment_id === row.id)).map((row) => {
        const course = data.courses.find((item) => item.id === row.course_id)
        const version = data.assignment_versions.find((item) => item.id === row.assignment_version_id)
        const indicator = data.indicators.find((item) => item.id === row.indicator_id)
        return { id: row.id, kind: "task", title: row.task_title ?? version?.payload.name ?? "Untitled assessment", semesterId: row.semester_id, semester: term(row.semester_id), course: course?.course_code ?? "Unknown course", campus: course?.campus_id ?? "not-specified", owner: person(row.faculty_id), date: row.due_on, status: row.status.replaceAll("_", " "), complete: ["submitted", "archived"].includes(row.status), details: [`PI ${indicator?.code ?? "Not specified"}`, `Saved assignment revision ${version?.revision_number ?? "Not specified"}`, `${data.statistics[row.id]?.total_students ?? 0} assessed students`] }
    })
    if (!isProgress) rows.push(...data.schedules.map((row): Row => ({ id: row.id, kind: "schedule", title: row.title, semesterId: row.semester_id, semester: term(row.semester_id), course: "", campus: "not-specified", owner: person(row.owner_id), date: row.due_on, status: "Saved schedule", complete: false, details: [`Program: ${data.programs.find((program) => program.id === row.program_id)?.name ?? row.program_id}`, "Program-level schedule; course and campus are not stored on this record."] })))
    rows.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    const base = rows.filter((row) => (!dashboardStatuses.length || dashboardStatuses.some((status) => status.replaceAll("_", " ") === row.status)) && (!semester || row.semesterId === semester) && (!campus || row.campus === campus) && (!subject || row.course.split(" ")[0] === subject) && `${row.title} ${row.course} ${row.semester} ${row.owner} ${row.status} ${row.kind} ${row.details.join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()))
    const tasks = base.filter((row) => row.kind === "task")
    const complete = tasks.filter((row) => row.complete).length
    const percentage = tasks.length ? Math.round(complete / tasks.length * 100) : 0
    const visible = base.filter((row) => summary === "all" || (summary === "ready" ? row.status === "ready for review" : summary === "schedules" ? row.kind === "schedule" : summary === "pending" ? row.kind === "task" && !row.complete : row.kind === "task" && row.complete))
    const selected = rows.find((row) => row.id === selection)
    const campuses = [...(data.campuses ?? []), { id: "not-specified", name: "Not specified / program schedule" }]
    return <div className={`coordinator-schedules ${isProgress ? "coordinator-assessment-progress" : ""}`}>
        {isCoverage && <p className="coordinator-page-notice">These assessment tasks have no saved report record. This list does not measure full program coverage or ABET attainment.</p>}
        <div className="coordinator-schedules-toolbar"><label>Semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{data.semesters.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label><div><button type="button" onClick={onCreateSchedule}><PortalIcon name="calendar-days" />Create schedule</button><button type="button" onClick={onAssignWork}><PortalIcon name="clipboard-list" />Assign work</button></div></div>
        <div className="coordinator-metrics" aria-label={isProgress ? "Assessment progress summary" : "Schedules and tasks summary"}>{[
            { label: isProgress ? "All matching assessments" : "All matching work", count: base.length, tone: "blue", filter: "all", icon: "clipboard-list" },
            { label: isProgress ? "Ready for review" : "Saved schedules", count: base.filter((row) => isProgress ? row.status === "ready for review" : row.kind === "schedule").length, tone: "amber", filter: isProgress ? "ready" : "schedules", icon: isProgress ? "file-text" : "calendar-days" },
            { label: "Submitted / archived", count: complete, tone: "teal", filter: "complete", icon: "circle-check" },
            { label: "Pending assessments", count: tasks.filter((row) => !row.complete).length, tone: "violet", filter: "pending", icon: "clock" },
        ].map((item) => <button type="button" key={item.filter} className={`coordinator-metric coordinator-metric-${item.tone}`} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summary === item.filter} onClick={() => { setSummary(item.filter); setSelection("") }}>
            {item.tone === "teal" ? <div className="coordinator-ring" role="progressbar" aria-label="Assessment task completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tasks.length ? percentage : undefined} aria-valuetext={`${complete} of ${tasks.length} assessment tasks submitted or archived`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" className="coordinator-ring-track" /><circle cx="22" cy="22" r="18" className="coordinator-ring-value" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{tasks.length ? `${percentage}%` : "--"}</span></div> : <span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div>
        </button>)}</div>
        <div className="coordinator-schedules-filters"><CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setCampus(""); setSubject(""); setSemester(""); setSearch(""); setSummary("all"); setDashboardStatuses([]) }} /><label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">{isProgress ? "Search assessment progress" : "Search schedules and tasks"}</span><input type="search" placeholder="Course, faculty, schedule, semester or status" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
        {summary !== "all" && <div className="coordinator-schedule-filter-note"><span>Summary filter: {summary === "ready" ? "Ready for review" : summary === "schedules" ? "Saved schedules" : summary === "pending" ? "Pending assessments" : "Submitted or archived assessments"}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        {dashboardStatuses.length > 0 && <div className="coordinator-schedule-filter-note"><span>Dashboard filter: {dashboardStatuses.map((status) => status.replaceAll("_", " ")).join(", ")}</span><button type="button" onClick={() => setDashboardStatuses([])}>Clear dashboard filter</button></div>}
        <div className="coordinator-schedules-layout">
            <section className="coordinator-schedules-list"><header><h3><PortalIcon name={isProgress ? "chart-no-axes-column" : "calendar-days"} />{isCoverage ? "Tasks missing report records" : isProgress ? "Assessment progress" : "Schedules & tasks"}</h3><span>{visible.length} of {base.length} records</span></header><div role="region" aria-label={isProgress ? "Assessment progress records" : "Schedules and tasks records"} tabIndex={0} className="coordinator-schedules-scroll"><table><thead><tr><th scope="col">{isProgress ? "Assessment" : "Work"}</th><th scope="col">Owner / Due</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>{visible.map((row) => <tr key={`${row.kind}-${row.id}`} className={selection === row.id ? "is-selected" : ""}><th scope="row"><span className={`coordinator-record-kind coordinator-kind-${row.kind}`}>{row.kind === "schedule" ? "Schedule" : "Assessment"}</span><strong>{row.title}</strong><span>{row.course ? `${row.course} / ` : ""}{row.semester}</span></th><td>{row.owner}<time dateTime={row.date}>Due {row.date}</time></td><td><span className={`coordinator-schedule-status ${row.complete ? "is-complete" : row.kind === "schedule" ? "is-schedule" : row.status === "ready for review" ? "is-ready" : row.status === "revision draft" ? "is-revision" : "is-pending"}`}>{row.status}</span></td><td><button type="button" aria-pressed={selection === row.id} aria-label={`View details: ${row.title}`} onClick={() => setSelection(row.id)}>View details</button></td></tr>)}</tbody></table>{!visible.length && <p role="status" className="coordinator-empty">{isProgress ? "No assessments match your search and filters." : "No schedules or tasks match your search and filters."}</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label={isProgress ? "Selected assessment progress" : "Selected schedule or task"}><header><h3><PortalIcon name="file-text" />{isProgress ? "Assessment details" : "Work details"}</h3></header><div>{selected ? <><h4>{selected.title}</h4><p>{selected.kind === "schedule" ? "Saved schedule" : "Assessment task"} / {selected.semester}</p>{selected.course && <p>{selected.course}</p>}<dl><div><dt>Responsible faculty / owner</dt><dd>{selected.owner}</dd></div><div><dt>Due date</dt><dd><time dateTime={selected.date}>{selected.date}</time></dd></div><div><dt>Status</dt><dd>{selected.status}</dd></div></dl>{selected.details.map((detail) => <p key={detail} className="coordinator-work-detail">{detail}</p>)}{isProgress && <div className="coordinator-report-history"><h5>Reporting history</h5><p>{data.reports.filter((report) => report.assessment_id === selected.id).length} saved report versions</p><p>{data.peer_reviews.filter((review) => review.assessment_id === selected.id && review.status === "completed").length} completed peer reviews / {data.peer_reviews.filter((review) => review.assessment_id === selected.id && review.status !== "completed").length} pending</p><p>Saved records indicate reporting progress, not confirmed ABET attainment.</p></div>}<div className="coordinator-task-actions"><PendingAction label={selected.kind === "schedule" ? "Edit schedule" : "Update assignment"} /><PendingAction label="Send reminder" /></div><p className="coordinator-schedule-note">Editing existing records and sending reminders are pending. Create schedule and Assign work use the existing demo forms.</p></> : <p>{isProgress ? "Select an assessment to review its faculty assignment, due date, status and reporting history." : "Select a schedule or task to view its owner, due date and linked information."}</p>}</div></section>
        </div>
        <p className="coordinator-schedule-note">{isProgress ? "AI-generated mock records. Completion reflects submitted or archived assessment tasks; it does not measure accreditation compliance." : "AI-generated mock records. Saved schedules are program-level; course and campus filters apply to assessment tasks."}</p>
    </div>
}
