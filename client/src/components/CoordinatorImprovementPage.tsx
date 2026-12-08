/**
 * File: CoordinatorImprovementPage.tsx
 * Purpose: Tracks recorded improvement actions, owners and follow-up review dates.
 * !!! Action editing, evidence storage, Actions Report PDFs and release saving are pending. [SD]
 * !!! A completed action status does not demonstrate evaluated effectiveness. [SD]
 *
 * Summary buttons filter recorded actions. Missing follow-up findings
 * stay labeled as not recorded.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { CourseFilters } from "./CourseFilters"
import { PendingAction } from "./PendingAction"
import { PortalIcon } from "./PortalIcon"

type Props = { initialSemesterId?: string; onOpenReport: (id: string) => void; onOpenAssessment: (id: string) => void }
export function CoordinatorImprovementPage({ initialSemesterId = "", onOpenReport, onOpenAssessment }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [semester, setSemester] = useState(initialSemesterId)
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    const [search, setSearch] = useState("")
    const [summary, setSummary] = useState("all")
    const [selection, setSelection] = useState("")
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load improvement actions.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading improvement actions...</p>
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    const rows = data.improvement_actions.map((action) => {
        const report = data.reports.find((row) => row.id === action.report_id)
        const assessment = data.assessments.find((row) => row.id === report?.assessment_id)
        const course = data.courses.find((row) => row.id === assessment?.course_id)
        const version = data.assignment_versions.find((row) => row.id === report?.assignment_version_id)
        const indicator = data.indicators.find((row) => row.id === assessment?.indicator_id)
        const outcome = data.outcomes.find((row) => row.id === indicator?.outcome_id)
        return { action, report, assessment, course, version, indicator, outcome, owner: data.users.find((row) => row.id === action.owner_id)?.name ?? "Unassigned", term: data.semesters.find((row) => row.id === assessment?.semester_id)?.label ?? "Not linked", complete: action.status === "completed" }
    }).sort((a, b) => a.action.review_on.localeCompare(b.action.review_on))
    const base = rows.filter((row) => (!semester || row.assessment?.semester_id === semester) && (!campus || (row.course?.campus_id ?? "not-specified") === campus) && (!subject || row.course?.course_code.split(" ")[0] === subject) && `${row.action.description} ${row.action.status} ${row.owner} ${row.course?.course_code} ${row.term} ${row.indicator?.code}`.toLowerCase().includes(search.trim().toLowerCase()))
    const complete = base.filter((row) => row.complete).length
    const due = base.filter((row) => !row.complete && row.action.review_on <= today).length
    const percentage = base.length ? Math.round(complete / base.length * 100) : 0
    const visible = base.filter((row) => summary === "all" || (summary === "planned" ? row.action.status === "planned" : summary === "complete" ? row.complete : !row.complete && row.action.review_on <= today))
    const selected = rows.find((row) => row.action.id === selection)
    const campuses = [...(data.campuses ?? []), { id: "not-specified", name: "Not specified" }]
    return <div className="coordinator-schedules coordinator-improvement">
        <div className="coordinator-schedules-toolbar"><label>Linked semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{data.semesters.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label><div><PendingAction label="Create improvement action" /><PendingAction label="Generate Actions Report PDF" /></div></div>
        <div className="coordinator-metrics" aria-label="Improvement action summary">{[
            { label: "All matching actions", count: base.length, tone: "blue", filter: "all", icon: "clipboard-list" },
            { label: "Planned actions", count: base.filter((row) => row.action.status === "planned").length, tone: "amber", filter: "planned", icon: "calendar-days" },
            { label: "Completed actions", count: complete, tone: "teal", filter: "complete", icon: "circle-check" },
            { label: "Follow-up reviews due", count: due, tone: "violet", filter: "due", icon: "clock" },
        ].map((item) => <button type="button" key={item.filter} className={`coordinator-metric coordinator-metric-${item.tone}`} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summary === item.filter} onClick={() => { setSummary(item.filter); setSelection("") }}>
            {item.tone === "teal" ? <div className="coordinator-ring" role="progressbar" aria-label="Recorded improvement action completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={base.length ? percentage : undefined} aria-valuetext={`${complete} of ${base.length} actions have completed status; effectiveness is not evaluated here`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" className="coordinator-ring-track" /><circle cx="22" cy="22" r="18" className="coordinator-ring-value" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{base.length ? `${percentage}%` : "--"}</span></div> : <span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div>
        </button>)}</div>
        <div className="coordinator-schedules-filters"><CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setCampus(""); setSubject(""); setSemester(""); setSearch(""); setSummary("all") }} /><label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">Search improvement actions</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Action, owner, course, PI or status" /></label></div>
        {summary !== "all" && <div className="coordinator-schedule-filter-note"><span>Summary filter: {summary === "planned" ? "Planned actions" : summary === "complete" ? "Completed actions" : "Follow-up review due today or earlier"}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        <div className="coordinator-schedules-layout"><section className="coordinator-schedules-list"><header><h3><PortalIcon name="clipboard-list" />Improvement actions</h3><span>{visible.length} of {base.length} actions</span></header><div className="coordinator-schedules-scroll" role="region" aria-label="Improvement action records" tabIndex={0}><table><thead><tr><th scope="col">Action / Context</th><th scope="col">Owner / Follow-up</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>{visible.map((row) => <tr key={row.action.id} className={selection === row.action.id ? "is-selected" : ""}><th scope="row"><strong>{row.action.description}</strong><span>{row.course?.course_code ?? "Course not linked"} / {row.term} / PI {row.indicator?.code ?? "Not linked"}</span></th><td>{row.owner}<time dateTime={row.action.review_on}>Review {row.action.review_on}</time>{!row.complete && row.action.review_on <= today && <span className="coordinator-followup-due">Follow-up due</span>}</td><td><span className={`coordinator-schedule-status ${row.complete ? "is-complete" : "is-pending"}`}>{row.action.status.replaceAll("_", " ")}</span></td><td><button type="button" aria-label={`View action: ${row.action.description}`} aria-pressed={selection === row.action.id} onClick={() => setSelection(row.action.id)}>View action</button></td></tr>)}</tbody></table>{!visible.length && <p role="status" className="coordinator-empty">No improvement actions match your search and filters.</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label="Selected improvement action"><header><h3><PortalIcon name="file-text" />Action details</h3></header><div>{selected ? <><h4>{selected.action.description}</h4><dl><div><dt>Owner</dt><dd>{selected.owner}</dd></div><div><dt>Status</dt><dd>{selected.action.status.replaceAll("_", " ")}</dd></div><div><dt>Follow-up review</dt><dd>{selected.action.review_on}</dd></div><div><dt>Course / Semester</dt><dd>{selected.course?.course_code ?? "Not linked"} / {selected.term}</dd></div><div><dt>Student outcome / PI</dt><dd>{selected.outcome?.code ?? "Not linked"} / {selected.indicator?.code ?? "Not linked"}</dd></div><div><dt>Report version</dt><dd>{selected.report?.report_version ?? "Not linked"}</dd></div></dl><section className="coordinator-improvement-source"><h5>Assessment and source report</h5><p>{selected.version?.payload.name ?? "No saved assignment linked"}</p><p className="coordinator-archive-filename">{selected.report?.filename ?? "No report linked"}</p><div className="coordinator-task-actions">{selected.report && <button type="button" onClick={() => onOpenReport(selected.report!.id)}>View report record</button>}{selected.assessment && <button type="button" onClick={() => onOpenAssessment(selected.assessment!.id)}>View assessment</button>}</div></section><section className="coordinator-improvement-followup"><h5>Follow-up and effectiveness</h5><dl><div><dt>Actions taken</dt><dd>Not recorded</dd></div><div><dt>Follow-up findings</dt><dd>Not recorded</dd></div><div><dt>Effectiveness evaluation</dt><dd>Not recorded</dd></div><div><dt>Follow-up evidence</dt><dd>Not connected</dd></div></dl><p>These fields are not stored in the current demo action records. Completion status alone is not proof that an action was effective.</p></section><div className="coordinator-task-actions"><PendingAction label="Edit action" /><PendingAction label="Add follow-up evidence" /><PendingAction label="Preview Actions Report" /><PendingAction label="Release to evaluator" /></div></> : <p>Select an action to review its owner, follow-up date, linked report and available follow-up information.</p>}</div></section>
        </div><p className="coordinator-schedule-note">AI-generated mock records. Semester filters the linked assessment; follow-up dates can fall outside that semester. Actions Report generation, editing and release are pending.</p>
    </div>
}
