/**
 * File: CoordinatorPeerReviewsPage.tsx
 * Purpose: Tracks assigned reviews, due dates, report versions and saved feedback.
 * !!! Reviewer assignment, reminders and production permissions remain pending. [SD]
 *
 * Summary buttons filter reviews. Details show saved feedback and open
 * the linked report in the archive.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { CourseFilters } from "./CourseFilters"
import { PendingAction } from "./PendingAction"
import { PortalIcon } from "./PortalIcon"

type Props = { initialSelectedId?: string; initialSemesterId?: string; initialPendingOnly?: boolean; onOpenArchive: (reportId: string) => void }
export function CoordinatorPeerReviewsPage({ initialSelectedId = "", initialSemesterId = "", initialPendingOnly = false, onOpenArchive }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [semester, setSemester] = useState(initialSemesterId)
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    const [search, setSearch] = useState("")
    const [summary, setSummary] = useState(initialPendingOnly ? "pending" : "all")
    const [selection, setSelection] = useState(initialSelectedId)
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load peer reviews.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading Coordinator peer reviews...</p>
    const person = (id?: string) => data.users.find((row) => row.id === id)?.name ?? "Unassigned"
    const rows = data.peer_reviews.map((review) => {
        const assessment = data.assessments.find((row) => row.id === review.assessment_id)
        const report = data.reports.find((row) => row.id === review.report_id)
        const version = data.assignment_versions.find((row) => row.id === report?.assignment_version_id)
        const course = data.courses.find((row) => row.id === assessment?.course_id)
        const term = data.semesters.find((row) => row.id === assessment?.semester_id)
        return { review, assessment, report, version, course, term, title: assessment?.task_title ?? version?.payload.name ?? "Unlinked assessment", reviewer: person(review.reviewer_id), faculty: person(assessment?.faculty_id) }
    }).sort((a, b) => Number(a.review.status === "completed") - Number(b.review.status === "completed") || a.review.due_on.localeCompare(b.review.due_on))
    const base = rows.filter((row) => (!semester || row.assessment?.semester_id === semester) && (!campus || (row.course?.campus_id ?? "not-specified") === campus) && (!subject || row.course?.course_code.split(" ")[0] === subject) && `${row.title} ${row.course?.course_code} ${row.term?.label} ${row.reviewer} ${row.faculty} ${row.review.status} ${row.report?.filename ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()))
    const complete = base.filter((row) => row.review.status === "completed").length
    const visible = base.filter((row) => summary === "all" || (summary === "pending" ? row.review.status !== "completed" : summary === "complete" ? row.review.status === "completed" : Boolean(row.review.feedback.trim())))
    const selected = rows.find((row) => row.review.id === selection)
    const percentage = base.length ? Math.round(complete / base.length * 100) : 0
    const campuses = [...(data.campuses ?? []), { id: "not-specified", name: "Not specified" }]
    return <div className="coordinator-schedules coordinator-peer-reviews">
        <div className="coordinator-schedules-toolbar"><label>Semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{data.semesters.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label><div><PendingAction label="Assign reviewer" /><PendingAction label="Send review reminders" /></div></div>
        <div className="coordinator-metrics" aria-label="Coordinator peer review summary">{[
            { label: "All matching reviews", count: base.length, tone: "blue", filter: "all", icon: "users" },
            { label: "Pending reviews", count: base.length - complete, tone: "amber", filter: "pending", icon: "clock" },
            { label: "Completed reviews", count: complete, tone: "teal", filter: "complete", icon: "circle-check" },
            { label: "Reviews with feedback", count: base.filter((row) => row.review.feedback.trim()).length, tone: "violet", filter: "feedback", icon: "file-text" },
        ].map((item) => <button type="button" key={item.filter} className={`coordinator-metric coordinator-metric-${item.tone}`} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summary === item.filter} onClick={() => { setSummary(item.filter); setSelection("") }}>
            {item.tone === "teal" ? <div className="coordinator-ring" role="progressbar" aria-label="Peer review completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={base.length ? percentage : undefined} aria-valuetext={`${complete} of ${base.length} peer reviews completed`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" className="coordinator-ring-track" /><circle cx="22" cy="22" r="18" className="coordinator-ring-value" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{base.length ? `${percentage}%` : "--"}</span></div> : <span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div>
        </button>)}</div>
        <div className="coordinator-schedules-filters"><CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setCampus(""); setSubject(""); setSemester(""); setSearch(""); setSummary("all") }} /><label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">Search Coordinator peer reviews</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Course, faculty, reviewer, report or status" /></label></div>
        {summary !== "all" && <div className="coordinator-schedule-filter-note"><span>Summary filter: {summary === "pending" ? "Pending reviews" : summary === "complete" ? "Completed reviews" : "Reviews with written feedback"}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        <div className="coordinator-schedules-layout"><section className="coordinator-schedules-list"><header><h3><PortalIcon name="users" />Peer review assignments</h3><span>{visible.length} of {base.length} reviews</span></header><div className="coordinator-schedules-scroll" role="region" aria-label="Coordinator peer review records" tabIndex={0}><table><thead><tr><th scope="col">Assessment / Report</th><th scope="col">Reviewer / Due</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>{visible.map((row) => <tr key={row.review.id} className={selection === row.review.id ? "is-selected" : ""}><th scope="row"><strong>{row.title}</strong><span>{row.course?.course_code ?? "Unknown course"} / {row.term?.label ?? "Unknown semester"} / Report v{row.report?.report_version ?? "?"}</span></th><td>{row.reviewer}<time dateTime={row.review.due_on}>Due {row.review.due_on}</time></td><td><span className={`coordinator-schedule-status ${row.review.status === "completed" ? "is-complete" : "is-pending"}`}>{row.review.status.replaceAll("_", " ")}</span></td><td><button type="button" aria-label={`View review: ${row.title}`} aria-pressed={selection === row.review.id} onClick={() => setSelection(row.review.id)}>View review</button></td></tr>)}</tbody></table>{!visible.length && <p role="status" className="coordinator-empty">No peer reviews match your search and filters.</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label="Coordinator review details"><header><h3><PortalIcon name="file-text" />Review details</h3></header><div>{selected ? <><h4>{selected.title}</h4><p>{selected.course?.course_code} / {selected.term?.label}</p><dl><div><dt>Assigned faculty</dt><dd>{selected.faculty}</dd></div><div><dt>Reviewer</dt><dd>{selected.reviewer}</dd></div><div><dt>Review due</dt><dd>{selected.review.due_on}</dd></div><div><dt>Review status</dt><dd>{selected.review.status.replaceAll("_", " ")}</dd></div><div><dt>Submitted report version</dt><dd>{selected.report?.report_version ?? "Not linked"}</dd></div><div><dt>Saved source revision</dt><dd>{selected.version?.revision_number ?? "Not linked"}</dd></div></dl><section className="coordinator-review-feedback"><h5>Saved review feedback</h5><p>{selected.review.feedback || "No feedback submitted yet."}</p></section><section className="coordinator-review-documents"><h5>Report and evidence</h5><p>{selected.report?.filename ?? "No report file linked"}</p><div className="coordinator-task-actions">{selected.report && <button type="button" onClick={() => onOpenArchive(selected.report!.id)}>View archive record</button>}<PendingAction label="Preview report PDF" /><PendingAction label="View submitted evidence" /></div></section><div className="coordinator-task-actions"><PendingAction label="Reassign reviewer" /><PendingAction label="Send reminder" /></div><p className="coordinator-schedule-note">Feedback is read-only here. Assigned Faculty use their workspace to save or complete a review. Reviewer management and document retrieval remain pending.</p></> : <p>Select a review to see its assigned faculty, reviewer, report version and saved feedback.</p>}</div></section>
        </div><p className="coordinator-schedule-note">AI-generated mock records. Review completion reflects the saved review status, not report approval or accreditation compliance.</p>
    </div>
}
