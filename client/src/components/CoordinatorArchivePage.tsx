/**
 * File: CoordinatorArchivePage.tsx
 * Purpose: Shows one archive list with saved report details and full-browser PDF links.
 * !!! Supplied examples and AI-generated report records are different sources. [SD]
 * !!! Production report generation, storage and evaluator release actions are pending. [SD]
 *
 * Open and Download appear in the list. Details show metadata and linked
 * materials without repeating the PDF buttons.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { CourseFilters } from "./CourseFilters"
import { PendingAction } from "./PendingAction"
import { PortalIcon } from "./PortalIcon"

type Props = { initialSelectedId?: string; initialSemesterId?: string; onOpenAssessment: (id: string) => void }
type Entry = { id: string; source: "sample" | "mock"; title: string; filename: string; course: string; semester: string; semesterId: string; campus: string; pi: string; owner: string; status: string; available: boolean; preview: string; download: string; description: string; assessmentId?: string; reportVersion?: number; sourceRevision?: number }
export function CoordinatorArchivePage({ initialSelectedId = "", initialSemesterId = "", onOpenAssessment }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [semester, setSemester] = useState(initialSemesterId)
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    const [search, setSearch] = useState("")
    const [summary, setSummary] = useState("all")
    const [selection, setSelection] = useState(initialSelectedId)
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load the report archive.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading Coordinator report archive...</p>
    const entries: Entry[] = data.sample_reports.map((row) => ({ id: `sample:${row.id}`, source: "sample", title: row.title, filename: row.filename, course: row.course_code, semester: row.semester, semesterId: data.semesters.find((term) => term.label === row.semester)?.id ?? row.semester, campus: row.campus_id ?? "not-specified", pi: row.pi_code, owner: "Not specified in catalog", status: "Historical example", available: row.file_available, preview: row.preview_url, download: row.download_url, description: `${row.page_count} pages / ${(row.size_bytes / 1024 / 1024).toFixed(1)} MB` }))
    for (const report of data.reports) {
        const assessment = data.assessments.find((row) => row.id === report.assessment_id)
        const version = data.assignment_versions.find((row) => row.id === report.assignment_version_id)
        const course = data.courses.find((row) => row.id === assessment?.course_id)
        entries.push({ id: report.id, source: "mock", title: assessment?.task_title ?? version?.payload.name ?? "Saved report", filename: report.filename, course: course?.course_code ?? "Unknown course", semester: data.semesters.find((term) => term.id === assessment?.semester_id)?.label ?? "Not specified", semesterId: assessment?.semester_id ?? "not-specified", campus: course?.campus_id ?? "not-specified", pi: data.indicators.find((row) => row.id === assessment?.indicator_id)?.code ?? "Not specified", owner: data.users.find((row) => row.id === assessment?.faculty_id)?.name ?? "Unassigned", status: report.status.replaceAll("_", " "), available: false, preview: "", download: "", description: `Version ${report.report_version} / Saved ${report.generated_at.slice(0, 10)}`, assessmentId: assessment?.id, reportVersion: report.report_version, sourceRevision: version?.revision_number })
    }
    const base = entries.filter((row) => (!semester || row.semesterId === semester) && (!campus || row.campus === campus) && (!subject || row.course.split(" ")[0] === subject) && `${row.title} ${row.filename} ${row.course} ${row.semester} ${row.pi} ${row.owner} ${row.status} ${row.source === "sample" ? "Supplied PDF" : "AI-generated mock record"}`.toLowerCase().includes(search.trim().toLowerCase()))
    const mocks = base.filter((row) => row.source === "mock")
    const archived = mocks.filter((row) => row.status === "archived").length
    const percentage = mocks.length ? Math.round(archived / mocks.length * 100) : 0
    const visible = base.filter((row) => summary === "all" || (summary === "pdfs" ? row.available : summary === "archived" ? row.source === "mock" && row.status === "archived" : row.source === "mock" && row.status === "submitted"))
    const selected = entries.find((row) => row.id === selection)
    const campuses = [...(data.campuses ?? []), { id: "not-specified", name: "Not specified" }]
    const semesters = [...new Map(entries.map((row) => [row.semesterId, { id: row.semesterId, label: row.semester }])).values()]
    return <div className="coordinator-schedules coordinator-archive">
        <div className="coordinator-schedules-toolbar"><label>Semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{semesters.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label><div><PendingAction label="Release to evaluator" /><PendingAction label="Withdraw evaluator release" /></div></div>
        <div className="coordinator-metrics" aria-label="Coordinator archive summary">{[
            { label: "All archive entries", count: base.length, tone: "blue", filter: "all", icon: "archive" },
            { label: "Available PDFs", count: base.filter((row) => row.available).length, tone: "amber", filter: "pdfs", icon: "file-text" },
            { label: "Archived report records", count: archived, tone: "teal", filter: "archived", icon: "circle-check" },
            { label: "Submitted report records", count: mocks.filter((row) => row.status === "submitted").length, tone: "violet", filter: "submitted", icon: "clipboard-list" },
        ].map((item) => <button type="button" key={item.filter} className={`coordinator-metric coordinator-metric-${item.tone}`} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summary === item.filter} onClick={() => { setSummary(item.filter); setSelection("") }}>
            {item.tone === "teal" ? <div className="coordinator-ring" role="progressbar" aria-label="Saved mock report archive status" aria-valuemin={0} aria-valuemax={100} aria-valuenow={mocks.length ? percentage : undefined} aria-valuetext={`${archived} of ${mocks.length} saved mock report records archived; supplied examples excluded`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" className="coordinator-ring-track" /><circle cx="22" cy="22" r="18" className="coordinator-ring-value" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{mocks.length ? `${percentage}%` : "--"}</span></div> : <span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div>
        </button>)}</div>
        <div className="coordinator-schedules-filters"><CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setCampus(""); setSubject(""); setSemester(""); setSearch(""); setSummary("all") }} /><label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">Search Coordinator archive</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Course, PI, faculty, filename or status" /></label></div>
        {summary !== "all" && <div className="coordinator-schedule-filter-note"><span>Summary filter: {summary === "pdfs" ? "Available PDFs" : summary === "archived" ? "Archived mock report records" : "Submitted mock report records"}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        <div className="coordinator-schedules-layout"><section className="coordinator-schedules-list"><header><h3><PortalIcon name="archive" />Report archive</h3><span>{visible.length} of {base.length} entries</span></header><div className="coordinator-schedules-scroll" role="region" aria-label="Coordinator archive records" tabIndex={0}><ul className="coordinator-archive-list">{visible.map((row) => <li key={row.id} className={selection === row.id ? "is-selected" : ""}><div><h4>{row.course} / PI {row.pi}</h4><p>{row.title}</p><p>{row.semester} / {row.description}</p><span className={`coordinator-record-kind ${row.source === "sample" ? "coordinator-kind-task" : "coordinator-kind-schedule"}`}>{row.source === "sample" ? "Supplied PDF" : "AI-generated mock record"}</span><span className={`coordinator-schedule-status ${row.status === "archived" ? "is-complete" : "is-schedule"}`}>{row.status}</span><p className="coordinator-archive-filename">{row.filename}</p></div><div className="coordinator-archive-actions"><button type="button" aria-label={`View archive details: ${row.filename}`} aria-pressed={selection === row.id} onClick={() => setSelection(row.id)}>View details</button>{row.available ? <><a href={`${row.preview}#view=FitH`} target="_blank" rel="noopener noreferrer" aria-label={`Open PDF: ${row.filename}`}>Open PDF</a><a href={row.download} className="coordinator-archive-download" aria-label={`Download PDF: ${row.filename}`}>Download</a></> : <span>{row.source === "sample" ? "PDF unavailable locally" : "PDF generation pending"}</span>}</div></li>)}</ul>{!visible.length && <p role="status" className="coordinator-empty">No archive entries match your search and filters.</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label="Coordinator archive details"><header><h3><PortalIcon name="file-text" />Report details</h3></header><div>{selected ? <ArchiveRecordDetails entry={selected} data={data} onOpenAssessment={onOpenAssessment} /> : <p>Select an archive entry to review its source, status and saved version. Available PDFs open in a full browser tab.</p>}</div></section>
        </div><p className="coordinator-schedule-note">One list of supplied historical PDFs and AI-generated mock records. Source labels remain separate; live report storage, access checks and evaluator-release saving are pending.</p>
    </div>
}


// Archive metadata must not imply that current task links are a frozen report snapshot.
function ArchiveRecordDetails({ entry, data, onOpenAssessment }: { entry: Entry; data: PortalData; onOpenAssessment: (id: string) => void }) {
    const historical = entry.source === "sample"
    const report = historical ? undefined : data.reports.find((row) => row.id === entry.id) as (PortalData["reports"][number] & { section_order?: string[]; submitted_at?: string; archived_at?: string }) | undefined
    const assessment = historical ? undefined : data.assessments.find((row) => row.id === entry.assessmentId)
    const version = data.assignment_versions.find((row) => row.id === report?.assignment_version_id)
    const indicator = data.indicators.find((row) => row.id === assessment?.indicator_id)
    const outcome = data.outcomes.find((row) => row.id === indicator?.outcome_id)
    const group = data.student_groups.find((row) => row.id === assessment?.student_group_id)
    const criterion = version?.payload.rubric.find((row) => row.id === assessment?.criterion_id)
    const sections = [...new Set(data.enrollments.filter((row) => row.course_id === assessment?.course_id && group?.student_ids.includes(row.student_id)).map((row) => data.sections.find((section) => section.id === row.section_id)?.section_code).filter(Boolean))]
    const evidence = data.evidence.filter((row) => row.assessment_id === assessment?.id && assessment?.evidence_ids.includes(row.id))
    const stats = assessment?.assignment_version_id === report?.assignment_version_id && assessment ? data.statistics[assessment.id] : undefined
    const reviews = report ? data.peer_reviews.filter((row) => row.report_id === report.id) : []
    const grants = data.access_grants.filter((row) => historical ? (row as typeof row & { sample_report_ids?: string[] }).sample_report_ids?.includes(entry.id.slice(7)) : row.report_ids.includes(entry.id))
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    const date = (value?: string) => value ? new Date(value).toLocaleString() : "Not recorded"
    const unknown = historical ? "Not specified in catalog" : "Not linked"
    const campusName = data.campuses?.find((row) => row.id === entry.campus)?.name ?? (historical ? "Not specified / unverified" : "Not specified")
    return <>
        <h4>{entry.title}</h4><p>{entry.course} / {entry.semester} / PI {entry.pi}</p>
        <section className="coordinator-archive-detail-block"><h5><PortalIcon name="graduation-cap" />Course and assessment</h5><dl>
            <div><dt>Source</dt><dd>{historical ? "Supplied historical PDF" : "AI-generated mock record"}</dd></div>
            <div><dt>Course</dt><dd>{entry.course}</dd></div><div><dt>Semester</dt><dd>{entry.semester}</dd></div>
            <div><dt>Campus</dt><dd>{campusName}</dd></div><div><dt>{historical ? "Section" : "Linked group sections"}</dt><dd>{historical ? unknown : sections.join(", ") || "Not specified"}</dd></div>
            <div><dt>Faculty</dt><dd>{historical ? unknown : entry.owner}</dd></div>
            <div><dt>Program</dt><dd>{data.programs.find((row) => row.id === outcome?.program_id)?.name ?? unknown}</dd></div>
            <div><dt>Student outcome</dt><dd>{outcome ? `${outcome.code}: ${outcome.description}` : unknown}</dd></div>
            <div><dt>Performance indicator</dt><dd>{indicator ? `${indicator.code}: ${indicator.description}` : `PI ${entry.pi}`}</dd></div>
            <div><dt>Saved rubric criterion</dt><dd>{criterion ? `${criterion.description} / ${criterion.points} points` : unknown}</dd></div>
        </dl></section>
        <section className="coordinator-archive-detail-block"><h5><PortalIcon name="archive" />Version and dates</h5><dl>
            <div><dt>Report status</dt><dd>{entry.status}</dd></div><div><dt>Report version</dt><dd>{entry.reportVersion ?? unknown}</dd></div>
            <div><dt>Saved source revision</dt><dd>{entry.sourceRevision ?? unknown}</dd></div>
            <div><dt>Generated / saved</dt><dd>{historical ? unknown : date(report?.generated_at)}</dd></div>
            <div><dt>Submitted</dt><dd>{historical ? unknown : date(report?.submitted_at)}</dd></div><div><dt>Archived</dt><dd>{historical ? unknown : date(report?.archived_at)}</dd></div>
        </dl><p className="coordinator-archive-filename">{entry.filename}</p></section>
        <section className="coordinator-archive-detail-block"><h5><PortalIcon name="file-text" />Report materials</h5>
            {historical ? <p>Materials are not indexed in the catalog. Inspect the original PDF using the archive list.</p> : <>
                <p>Recorded section list: {report?.section_order?.map((section) => section.replaceAll("_", " ")).join(", ") || "Not recorded"}. The mock PDF has not been generated.</p>
                <dl><div><dt>Rubric</dt><dd>{criterion ? "Linked saved criterion available" : "Not linked"}</dd></div>
                    <div><dt>PI results</dt><dd>{stats ? `${stats.total_students} assessed students / average ${stats.mean_score ?? "Unavailable"}` : "Report-version results unavailable"}</dd></div>
                    <div><dt>Faculty explanation</dt><dd>{assessment?.faculty_explanation.trim() ? "Current linked explanation available" : "No linked explanation"}</dd></div>
                    <div><dt>Current evidence links</dt><dd>{["high", "middle", "low"].map((band) => `${band}: ${evidence.filter((row) => row.band === band).length}`).join(" / ")}</dd></div>
                    <div><dt>Grading comments</dt><dd>{evidence.filter((row) => row.instructor_feedback.trim()).length} of {evidence.length} linked examples</dd></div>
                    <div><dt>Original sample files</dt><dd>{evidence.filter((row) => row.file_available).length} available / {evidence.length} linked examples</dd></div>
                </dl><p className="coordinator-schedule-note">Group sections, explanation, results and evidence are linked task data. A frozen per-report snapshot is not connected; these links do not prove the contents of an archived PDF.</p>
            </>}
        </section>
        <section className="coordinator-archive-detail-block"><h5><PortalIcon name="users" />Peer reviews</h5>
            {historical ? <p>{unknown}</p> : <><p>{reviews.filter((row) => row.status === "completed").length} completed / {reviews.filter((row) => row.status !== "completed").length} pending for this report version.</p>{reviews.map((review) => <article key={review.id} className="coordinator-archive-review"><strong>{data.users.find((row) => row.id === review.reviewer_id)?.name ?? "Unassigned"}</strong><p>{review.status.replaceAll("_", " ")} / Due {review.due_on}</p><p>{review.feedback || "No feedback submitted yet."}</p></article>)}</>}
        </section>
        <section className="coordinator-archive-detail-block"><h5><PortalIcon name="users" />Evaluator release</h5><p>Production release status: pending - release saving and permissions are not connected.</p><p>{grants.length} demo access grants recorded for this entry.</p>{grants.map((grant) => <p key={grant.id}>{data.users.find((row) => row.id === grant.user_id)?.name ?? "Demo evaluator"} / {grant.expires_on >= today ? "Active demo grant" : "Expired demo grant"} / Expires {grant.expires_on}</p>)}<p className="coordinator-schedule-note">Demo grants are not proof of production authorization.</p><div className="coordinator-task-actions"><PendingAction label="Release to evaluator" /><PendingAction label="Withdraw evaluator release" /></div></section>
        <div className="coordinator-archive-actions">{!entry.available && <PendingAction label="Preview report PDF" />}{entry.assessmentId && <button type="button" onClick={() => onOpenAssessment(entry.assessmentId!)}>View assessment</button>}</div>
    </>
}
