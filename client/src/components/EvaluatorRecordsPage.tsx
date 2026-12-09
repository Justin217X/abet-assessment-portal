/**
 * File: EvaluatorRecordsPage.tsx
 * Purpose: Shows released demo reports or their linked improvement actions.
 * Summary buttons filter the list. Available PDFs open in full browser tabs.
 * !!! Browser release filters are demo behavior, not production authorization. [SD]
 * !!! Real sign-in, saved report files and follow-up evidence remain pending. [SD]
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { CourseFilters } from "./CourseFilters"
import { PendingEvaluatorAction } from "./PendingEvaluatorAction"
import { PortalIcon } from "./PortalIcon"

type Props = { view: "reports" | "improvement"; initialSelectedId?: string; onOpenReport?: (id: string) => void }
type Entry = { id: string; title: string; course: string; campus: string; semester: string; pi: string; source: string; status: string; filename: string; available: boolean; preview: string; download: string; details: [string, string][]; reportId?: string; reviewOn?: string }

export function EvaluatorRecordsPage({ view, initialSelectedId = "", onOpenReport }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [samples, setSamples] = useState<PortalData["sample_reports"]>([])
    const [error, setError] = useState("")
    const [search, setSearch] = useState("")
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    const [semester, setSemester] = useState("")
    const [summary, setSummary] = useState("all")
    const [selection, setSelection] = useState(initialSelectedId)
    const isReports = view === "reports"
    useEffect(() => {
        const controller = new AbortController()
        async function load() {
            const records = await loadPortalData(controller.signal)
            if (view === "reports") {
                // Keep the server's Evaluator catalog; never use the unrestricted sample catalog.
                const response = await fetch("/api/demo/evaluator/sample-reports/", { signal: controller.signal })
                if (!response.ok) throw new Error("Could not load released PDF examples. Check Django.")
                const body = await response.json()
                if (!Array.isArray(body.sample_reports)) throw new Error("The released PDF catalog returned an invalid response.")
                if (!controller.signal.aborted) setSamples(body.sample_reports)
            }
            if (!controller.signal.aborted) setData(records)
        }
        load().catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load released records.") })
        return () => controller.abort()
    }, [view])
    if (error) return <p role="alert" className="evaluator-notice is-error">{error}</p>
    if (!data) return <p role="status">Loading released review records...</p>

    // Preserve the existing fixed demo profile and expiry/status checks.
    const today = data.metadata.current_date ?? `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`
    const allowed = new Set(data.access_grants.filter((grant) => grant.user_id === "evaluator-1" && grant.expires_on >= today).flatMap((grant) => grant.report_ids))
    const released = data.reports.filter((report) => allowed.has(report.id) && ["submitted", "archived"].includes(report.status))
    const context = (report: PortalData["reports"][number]) => {
        const task = data.assessments.find((row) => row.id === report.assessment_id)
        const course = data.courses.find((row) => row.id === task?.course_id)
        const version = data.assignment_versions.find((row) => row.id === report.assignment_version_id)
        return { task, course, version, semester: data.semesters.find((row) => row.id === task?.semester_id)?.label ?? "Not specified", pi: data.indicators.find((row) => row.id === task?.indicator_id)?.code ?? "Not specified" }
    }
    const rows: Entry[] = isReports ? [
        ...samples.map((row): Entry => ({ id: row.id, title: row.title, course: row.course_code, campus: row.campus_id ?? "not-specified", semester: row.semester, pi: row.pi_code, source: "Historical PDF", status: "Released example", filename: row.filename, available: row.file_available, preview: row.preview_url, download: row.download_url, details: [["Source", "Supplied original PDF; not AI-generated"], ["Campus", data.campuses?.find((campus) => campus.id === row.campus_id)?.name ?? "Not specified in catalog"], ["Pages", String(row.page_count)], ["File size", `${(row.size_bytes / 1024 / 1024).toFixed(1)} MB`], ["Report version / faculty", "Not specified in catalog"]] })),
        ...released.map((report): Entry => {
            const { task, course, version, semester, pi } = context(report)
            return { id: report.id, title: version?.payload.name ?? "Report title not specified", course: course?.course_code ?? "Not specified", campus: course?.campus_id ?? "not-specified", semester, pi, source: "AI mock record", status: report.status, filename: report.filename, available: false, preview: "", download: "", details: [["Source", "AI-generated fictional report record"], ["Report version", String(report.report_version)], ["Saved source revision", String(version?.revision_number ?? "Not specified")], ["Generated", report.generated_at.slice(0, 10)], ["Faculty", data.users.find((row) => row.id === task?.faculty_id)?.name ?? "Not specified"], ["Campus", data.campuses?.find((row) => row.id === course?.campus_id)?.name ?? "Not specified"], ["PDF file", "Not connected"], ["Linked evidence", "File access is pending; current task links are not a frozen report snapshot."]] }
        }),
    ] : data.improvement_actions.flatMap((action): Entry[] => {
        const report = released.find((row) => row.id === action.report_id)
        if (!report) return []
        const { course, semester, pi } = context(report)
        return [{ id: action.id, title: action.description, course: course?.course_code ?? "Not specified", campus: course?.campus_id ?? "not-specified", semester, pi, source: "AI mock record", status: action.status, filename: "", available: false, preview: "", download: "", reportId: report.id, reviewOn: action.review_on, details: [["Owner", data.users.find((row) => row.id === action.owner_id)?.name ?? "Not specified"], ["Follow-up review date", action.review_on], ["Linked report version", String(report.report_version)], ["Actions taken", "Not recorded"], ["Follow-up findings", "Not recorded"], ["Effectiveness", "Not evaluated"], ["Follow-up evidence", "Not connected"]] }]
    })
    const base = rows.filter((row) => (!campus || row.campus === campus) && (!subject || row.course.split(" ")[0] === subject) && (!semester || row.semester === semester) && `${row.title} ${row.course} ${row.semester} ${row.pi} ${row.status} ${row.source} ${row.filename}`.toLowerCase().includes(search.trim().toLowerCase()))
    const matches = (row: Entry, filter: string) => filter === "all" || (isReports ? filter === "historical" ? row.source === "Historical PDF" : filter === "mock" ? row.source === "AI mock record" : row.available : filter === "planned" ? row.status === "planned" : filter === "completed" ? row.status === "completed" : Boolean(row.reviewOn && row.reviewOn <= today && row.status !== "completed"))
    const visible = base.filter((row) => matches(row, summary))
    const selected = visible.find((row) => row.id === selection)
    const metrics = isReports ? [{ id: "all", label: "Released records", icon: "archive" }, { id: "historical", label: "Historical examples", icon: "file-text" }, { id: "mock", label: "Mock report records", icon: "clipboard-list" }, { id: "available", label: "Available PDFs", icon: "circle-check" }] : [{ id: "all", label: "Linked actions", icon: "clipboard-list" }, { id: "planned", label: "Planned actions", icon: "clock" }, { id: "completed", label: "Completed actions", icon: "circle-check" }, { id: "due", label: "Follow-up due", icon: "calendar-days" }]
    const campuses = [...(data.campuses ?? []), ...(rows.some((row) => row.campus === "not-specified") ? [{ id: "not-specified", name: "Not specified" }] : [])]
    return <div className="evaluator-records">
        <p className="evaluator-notice">{isReports ? "Read-only demo: supplied historical PDFs and AI mock records. Historical campuses are unverified. Live permissions, mock PDFs and evidence links are pending." : "Read-only demo: actions linked to released reports. Live permissions and follow-up files are pending. Completed status does not confirm effectiveness."}</p>
        <div className="evaluator-metrics" aria-label={isReports ? "Released report summary" : "Improvement action summary"}>{metrics.map((item, index) => <button type="button" key={item.id} className={`evaluator-metric tone-${index}`} aria-pressed={summary === item.id} onClick={() => { setSummary(item.id); setSelection("") }}><span className="evaluator-metric-icon"><PortalIcon name={item.icon} /></span><span><strong>{base.filter((row) => matches(row, item.id)).length}</strong><span>{item.label}</span></span></button>)}</div>
        <div className="evaluator-filters"><CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setCampus(""); setSubject(""); setSemester(""); setSearch(""); setSummary("all"); setSelection("") }} /><label>Semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{[...new Set(rows.map((row) => row.semester))].sort().map((term) => <option key={term}>{term}</option>)}</select></label><label className="evaluator-search"><span>Search {isReports ? "released reports" : "improvement actions"}</span><input type="search" placeholder="Course, title, PI or status" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
        {summary !== "all" && <div className="evaluator-filter-note"><span>Showing: {metrics.find((item) => item.id === summary)?.label}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        <div className="evaluator-columns">
            <section className="evaluator-panel evaluator-list"><header><h3><PortalIcon name={isReports ? "archive" : "clipboard-list"} />{isReports ? "Released reports & evidence" : "Released improvement actions"}</h3><span>{visible.length} of {base.length}</span></header><div role="region" aria-label={isReports ? "Released report records" : "Released improvement records"} tabIndex={0} className="evaluator-scroll"><ul>{visible.map((row) => <li key={row.id} className={selected?.id === row.id ? "is-selected" : ""}><div className="evaluator-row-title"><h4>{row.title}</h4><span className={`evaluator-tag ${row.source === "Historical PDF" ? "is-historical" : "is-mock"}`}>{row.source}</span></div><p>{row.course} / {row.semester} / PI {row.pi}</p><p>{row.status.replaceAll("_", " ")}{row.reviewOn ? ` / Review ${row.reviewOn}` : ""}</p>{row.filename && <p className="evaluator-filename">{row.filename}</p>}<div className="evaluator-actions"><button type="button" aria-pressed={selected?.id === row.id} aria-label={`View details: ${row.title}`} onClick={() => setSelection(row.id)}>View details</button>{row.available ? <><a href={row.preview} target="_blank" rel="noreferrer">Open PDF in full tab</a><a href={row.download}>Download PDF</a></> : isReports ? <span className="evaluator-unavailable">PDF not connected</span> : null}</div></li>)}</ul>{!visible.length && <p role="status" className="evaluator-empty">No released records match your search and filters.</p>}</div></section>
            <section className="evaluator-panel evaluator-details" aria-label="Selected review details"><header><h3><PortalIcon name="file-text" />{isReports ? "Report details" : "Action details"}</h3></header><div className="evaluator-scroll">{selected ? <><h4>{selected.title}</h4><p>{selected.course} / {selected.semester} / PI {selected.pi}</p>{isReports ? <EvaluatorReportDetails key={selected.id} entry={selected} data={data} today={today} /> : <dl>{selected.details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}{selected.reportId && <div className="evaluator-actions"><button type="button" onClick={() => onOpenReport?.(selected.reportId!)}>View linked report</button></div>}<div className="evaluator-actions">{isReports ? <PendingEvaluatorAction label="View linked assessment evidence" /> : <><PendingEvaluatorAction label="Preview Actions Report" /><PendingEvaluatorAction label="Download Actions Report" /><PendingEvaluatorAction label="View follow-up evidence" /></>}</div></> : <p className="evaluator-empty">Choose a record to view its details.</p>}</div></section>
        </div>
    </div>
}

// Keep essential metadata visible first. Longer report context expands on request.
// !!! Linked task information is not a frozen copy of the archived report. [SD]
function EvaluatorReportDetails({ entry, data, today }: { entry: Entry; data: PortalData; today: string }) {
    const historical = entry.source === "Historical PDF"
    const report = historical ? undefined : data.reports.find((row) => row.id === entry.id) as (PortalData["reports"][number] & { section_order?: string[]; submitted_at?: string; archived_at?: string }) | undefined
    const task = data.assessments.find((row) => row.id === report?.assessment_id)
    const course = data.courses.find((row) => row.id === task?.course_id)
    const version = data.assignment_versions.find((row) => row.id === report?.assignment_version_id)
    const indicator = data.indicators.find((row) => row.id === task?.indicator_id)
    const outcome = data.outcomes.find((row) => row.id === indicator?.outcome_id)
    const group = data.student_groups.find((row) => row.id === task?.student_group_id)
    const criterion = version?.payload.rubric.find((row) => row.id === task?.criterion_id)
    const evidence = data.evidence.filter((row) => row.assessment_id === task?.id && task?.evidence_ids.includes(row.id))
    const statistics = task && task.assignment_version_id === report?.assignment_version_id ? data.statistics[task.id] : undefined
    const reviews = data.peer_reviews.filter((row) => row.report_id === report?.id)
    const sections = [...new Set(data.enrollments.filter((row) => row.course_id === course?.id && group?.student_ids.includes(row.student_id)).map((row) => data.sections.find((section) => section.id === row.section_id)?.section_code).filter(Boolean))]
    const grants = data.access_grants.filter((grant) => grant.user_id === "evaluator-1" && grant.expires_on >= today && (historical ? (grant as typeof grant & { sample_report_ids?: string[] }).sample_report_ids?.includes(entry.id) : grant.report_ids.includes(entry.id)))
    const unknown = historical ? "Not specified in catalog" : "Not recorded"
    const essential: [string, string][] = [
        ["Campus", data.campuses?.find((row) => row.id === entry.campus)?.name ?? (historical ? "Unverified / not specified" : "Not specified")],
        ["Faculty", data.users.find((row) => row.id === task?.faculty_id)?.name ?? unknown],
        ["Program", data.programs.find((row) => row.id === outcome?.program_id)?.name ?? unknown],
        ["Report version", report ? String(report.report_version) : unknown],
        ["Generated", report?.generated_at.slice(0, 10) ?? unknown],
        ["Demo access expires", grants.length ? grants.map((row) => row.expires_on).sort().at(-1)! : "Not specified in catalog"],
    ]
    return <div className="evaluator-report-overview">
        <div className="evaluator-detail-badges"><span className="evaluator-tag">{entry.source}</span><span className="evaluator-tag is-historical">{entry.status}</span><span className="evaluator-tag">{entry.available ? "PDF available" : "PDF not connected"}</span></div>
        <dl className="evaluator-glance">{essential.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <details className="evaluator-detail-section"><summary>Outcome, PI & report version</summary><dl>
            <div><dt>Student outcome</dt><dd>{outcome ? `${outcome.code}: ${outcome.description}` : unknown}</dd></div>
            <div><dt>Performance indicator</dt><dd>{indicator ? `${indicator.code}: ${indicator.description}` : `PI ${entry.pi} / description not specified in catalog`}</dd></div>
            <div><dt>Saved rubric criterion</dt><dd>{criterion ? `${criterion.description} / ${criterion.points} points` : unknown}</dd></div>
            <div><dt>Saved source revision</dt><dd>{version ? String(version.revision_number) : unknown}</dd></div>
            <div><dt>Submitted / archived dates</dt><dd>{report ? `${report.submitted_at?.slice(0, 10) ?? "Not recorded"} / ${report.archived_at?.slice(0, 10) ?? "Not recorded"}` : unknown}</dd></div>
            <div><dt>Filename</dt><dd className="evaluator-filename">{entry.filename}</dd></div>
        </dl></details>
        <details className="evaluator-detail-section"><summary>Report materials & evidence</summary>{historical ? <><p>The catalog does not index the contents of historical PDFs. Use Open PDF in the list to inspect the supplied original.</p><dl>{entry.details.filter(([label]) => ["Pages", "File size"].includes(label)).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></> : <><dl>
            <div><dt>Recorded report sections</dt><dd>{report?.section_order?.map((section) => section.replaceAll("_", " ")).join(", ") || "Not recorded"}</dd></div>
            <div><dt>Linked group sections</dt><dd>{sections.join(", ") || "Not specified"}</dd></div>
            <div><dt>Linked PI results</dt><dd>{statistics ? `${statistics.total_students} assessed / average ${statistics.mean_score ?? "Unavailable"}` : "Report-version results unavailable"}</dd></div>
            <div><dt>Faculty explanation</dt><dd>{task?.faculty_explanation.trim() ? "Current linked explanation available" : "Not recorded"}</dd></div>
            <div><dt>Linked evidence examples</dt><dd>{["high", "middle", "low"].map((band) => `${band}: ${evidence.filter((row) => row.band === band).length}`).join(" / ")}</dd></div>
            <div><dt>Grading comments</dt><dd>{evidence.filter((row) => row.instructor_feedback.trim()).length} of {evidence.length} linked examples</dd></div>
        </dl><p>Results, sections, explanation and evidence are current linked task data. They do not confirm the contents of a frozen report PDF. File access is pending.</p></>}</details>
        <details className="evaluator-detail-section"><summary>Peer review & improvement links</summary>{historical ? <p>{unknown}</p> : <><p>{reviews.filter((row) => row.status === "completed").length} completed / {reviews.filter((row) => row.status !== "completed").length} pending peer reviews for this report version.</p><p>{data.improvement_actions.filter((row) => row.report_id === report?.id).length} linked improvement actions. Review them on Improvement actions.</p></>}<p>Release is for the fixed demo profile. Production authorization is not connected.</p></details>
    </div>
}
