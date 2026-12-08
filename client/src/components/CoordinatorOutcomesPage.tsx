/**
 * File: CoordinatorOutcomesPage.tsx
 * Purpose: Shows outcome-to-PI links and their saved assessment/rubric mappings.
 * !!! These demo counts are not accreditation coverage or attainment decisions. [SD]
 * !!! Adding definitions and saving mapping changes remain pending. [SD]
 *
 * Filters narrow linked assessments. PI definitions stay visible even
 * when they have no matching assessment.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { CourseFilters } from "./CourseFilters"
import { PendingAction } from "./PendingAction"
import { PortalIcon } from "./PortalIcon"

type Props = { onOpenAssessment: (id: string) => void }
export function CoordinatorOutcomesPage({ onOpenAssessment }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [program, setProgram] = useState("")
    const [semester, setSemester] = useState("")
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    const [search, setSearch] = useState("")
    const [summary, setSummary] = useState("all")
    const [selection, setSelection] = useState("")
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load outcomes and PIs.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading outcomes and performance indicators...</p>
    const rows = data.indicators.map((indicator) => {
        const outcome = data.outcomes.find((row) => row.id === indicator.outcome_id)
        const links = data.assessments.filter((row) => {
            const course = data.courses.find((item) => item.id === row.course_id)
            return row.indicator_id === indicator.id && (!semester || row.semester_id === semester) && (!campus || (course?.campus_id ?? "not-specified") === campus) && (!subject || course?.course_code.split(" ")[0] === subject)
        })
        const courses = [...new Set(links.map((task) => data.courses.find((course) => course.id === task.course_id)?.course_code ?? "Unknown course"))]
        const reports = data.reports.filter((report) => links.some((task) => task.id === report.assessment_id))
        return { indicator, outcome, links, courses, reports }
    })
    // Keep PI definitions visible even when the chosen semester has no assessment links.
    const base = rows.filter((row) => (!program || row.outcome?.program_id === program) && `${row.indicator.code} ${row.indicator.description} ${row.outcome?.code} ${row.outcome?.description} ${row.courses.join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()))
    const linked = base.filter((row) => row.links.length > 0).length
    const withReports = base.filter((row) => row.reports.length > 0).length
    const percentage = base.length ? Math.round(withReports / base.length * 100) : 0
    const visible = base.filter((row) => summary === "all" || (summary === "linked" ? row.links.length > 0 : summary === "reports" ? row.reports.length > 0 : row.links.length === 0))
    const selected = rows.find((row) => row.indicator.id === selection)
    const campuses = [...(data.campuses ?? []), { id: "not-specified", name: "Not specified" }]
    return <div className="coordinator-schedules coordinator-outcomes">
        <div className="coordinator-schedules-toolbar"><div className="coordinator-outcome-scope"><label>Program<select value={program} onChange={(event) => setProgram(event.target.value)}><option value="">All programs</option>{data.programs.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label><label>Semester<select value={semester} onChange={(event) => setSemester(event.target.value)}><option value="">All available semesters</option>{data.semesters.map((row) => <option key={row.id} value={row.id}>{row.label}</option>)}</select></label></div><div><PendingAction label="Add outcome" /><PendingAction label="Add PI" /><PendingAction label="Edit mapping" /></div></div>
        <div className="coordinator-metrics" aria-label="Outcomes and PI summary">{[
            { label: "All matching PIs", count: base.length, tone: "blue", filter: "all", icon: "clipboard-list" },
            { label: "PIs with assessments", count: linked, tone: "amber", filter: "linked", icon: "graduation-cap" },
            { label: "PIs with report records", count: withReports, tone: "teal", filter: "reports", icon: "file-text" },
            { label: "PIs without assessments", count: base.length - linked, tone: "violet", filter: "gaps", icon: "circle-exclamation-point" },
        ].map((item) => <button type="button" key={item.filter} className={`coordinator-metric coordinator-metric-${item.tone}`} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summary === item.filter} onClick={() => { setSummary(item.filter); setSelection("") }}>
            {item.tone === "teal" ? <div className="coordinator-ring" role="progressbar" aria-label="PIs linked to saved report records" aria-valuemin={0} aria-valuemax={100} aria-valuenow={base.length ? percentage : undefined} aria-valuetext={`${withReports} of ${base.length} PIs have linked report records; not an attainment measure`}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" className="coordinator-ring-track" /><circle cx="22" cy="22" r="18" className="coordinator-ring-value" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg><span>{base.length ? `${percentage}%` : "--"}</span></div> : <span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div>
        </button>)}</div>
        <div className="coordinator-schedules-filters"><CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setProgram(""); setSemester(""); setCampus(""); setSubject(""); setSearch(""); setSummary("all") }} /><label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">Search outcomes and PIs</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Outcome, PI, description or course" /></label></div>
        {summary !== "all" && <div className="coordinator-schedule-filter-note"><span>Summary filter: {summary === "linked" ? "PIs with assessment links" : summary === "reports" ? "PIs with saved report records" : "PIs without assessment links"}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        <div className="coordinator-schedules-layout"><section className="coordinator-schedules-list"><header><h3><PortalIcon name="clipboard-list" />Outcome and PI mappings</h3><span>{visible.length} of {base.length} PIs</span></header><div className="coordinator-schedules-scroll" role="region" aria-label="Outcome and PI records" tabIndex={0}><table><thead><tr><th scope="col">Performance indicator</th><th scope="col">Outcome / Courses</th><th scope="col">Linked records</th><th scope="col">Action</th></tr></thead><tbody>{visible.map((row) => <tr key={row.indicator.id} className={selection === row.indicator.id ? "is-selected" : ""}><th scope="row"><span className="coordinator-record-kind coordinator-kind-task">PI {row.indicator.code}</span><strong>{row.indicator.description}</strong></th><td>{row.outcome ? `${row.outcome.program_id} / Outcome ${row.outcome.code}` : "Outcome not linked"}<span className="coordinator-outcome-course-list">{row.courses.join(", ") || "No courses linked in this scope"}</span></td><td><span className={`coordinator-schedule-status ${row.links.length ? "is-complete" : "is-pending"}`}>{row.links.length} assessments</span><span className="coordinator-outcome-course-list">{row.reports.length} report records</span></td><td><button type="button" aria-label={`View mapping: PI ${row.indicator.code}`} aria-pressed={selection === row.indicator.id} onClick={() => setSelection(row.indicator.id)}>View mapping</button></td></tr>)}</tbody></table>{!visible.length && <p role="status" className="coordinator-empty">No PIs match your search and filters.</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label="Selected PI mapping"><header><h3><PortalIcon name="file-text" />Mapping details</h3></header><div>{selected ? <><h4>PI {selected.indicator.code}: {selected.indicator.description}</h4><section className="coordinator-outcome-definition"><h5>{selected.outcome ? `Outcome ${selected.outcome.code}` : "Outcome not linked"}</h5><p>{selected.outcome?.description ?? "No outcome definition is linked to this PI."}</p><p>{data.programs.find((row) => row.id === selected.outcome?.program_id)?.name ?? "Program not specified"}</p></section><h5>Linked assessments and rubric criteria</h5>{selected.links.map((task) => {
                const version = data.assignment_versions.find((row) => row.id === task.assignment_version_id)
                const criterion = version?.payload.rubric.find((row) => row.id === task.criterion_id)
                const course = data.courses.find((row) => row.id === task.course_id)
                return <article className="coordinator-pi-assessment" key={task.id}><h6>{task.task_title ?? version?.payload.name ?? "Untitled assessment"}</h6><p>{course?.course_code} / {data.semesters.find((row) => row.id === task.semester_id)?.label}</p><p>Rubric: {criterion?.description ?? "Criterion not found"}{criterion ? ` / ${criterion.points} points` : ""}</p><p>{data.reports.filter((row) => row.assessment_id === task.id).length} saved report versions</p><button type="button" onClick={() => onOpenAssessment(task.id)}>View assessment</button></article>
            })}{!selected.links.length && <p>No assessment links exist in the selected scope.</p>}<p className="coordinator-schedule-note">Links use each assessment's saved assignment version. Report records do not guarantee available evidence files, outcome attainment or complete ABET coverage.</p></> : <p>Select a PI to review its outcome, course, assessment and saved rubric-criterion links.</p>}</div></section>
        </div><p className="coordinator-schedule-note">AI-generated mock mappings. Semester, campus and subject filter assessment links; PI definitions stay visible so missing links can be identified. These are not approved attainment targets.</p>
    </div>
}
