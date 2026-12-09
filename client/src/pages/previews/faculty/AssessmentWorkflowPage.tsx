/**
 * File: AssessmentWorkflowPage.tsx
 * Purpose: Lets faculty review an assessment, confirm its roster, and edit report details.
 *
 * !!! Demo records load from Django, but drafts and group confirmation save only in this browser tab. [SD]
 *
 * !!! TODO:
 * - api/portalData.ts and Django: Load records for the signed-in Faculty user.
 * - Django: Save drafts, group confirmation, and selected evidence against a report version.
 * - source_connectors.py and Django: Connect approved Canvas and roster refresh.
 * - Add the CSV/Excel roster reader and checked saving before enabling upload.
 * - EvidenceSelector.tsx and Django: Connect approved student files and uploads.
 * - reports app: Connect production report generation to saved versions and original Canvas files, and store finalized PDFs.
 * - Connect submission, revision, and archiving without overwriting earlier submitted versions.
 * - Keep Canvas scores and rubrics read-only; corrections belong in Canvas.
 * - Check explanation requirements and sample-selection rules against the agreed report format.
 * [SD]
 *
 * The assessment list keeps its filters when returning from a report.
 * Report cards grow to show their content, and the back button returns to the list.
 */

import { FacultyAssessmentList } from "../../../components/FacultyAssessmentList"
import { PendingAction } from "../../../components/PendingAction"
import { EvidenceSelector } from "../../../components/EvidenceSelector"
import { PortalIcon } from "../../../components/PortalIcon"
import { useEffect, useRef, useState } from "react"
import { AssessmentProgress } from "../../../components/StatusProgress"
import { recordDemoActivity } from "../../../api/demoActivity"
import { loadPortalData } from "../../../api/portalData"
import type { PortalData } from "../../../api/portalData"

type Step = "source" | "roster"

type Assessment = PortalData["assessments"][number]
type Draft = { explanation: string; confirmed: boolean; evidence: string[] }

type WorkflowProps = { initialStatuses?: string[]; initialSemesterId?: string; initialStep?: Step; chooseAssessment?: boolean; initialAssessmentId?: string; onOpenRoster?: (assessmentId: string) => void }

export function AssessmentWorkflowPage({
    initialStatuses = [],
    initialSemesterId = "",
    initialStep = "source",
    chooseAssessment = false,
    initialAssessmentId = "",
    onOpenRoster,
}: WorkflowProps) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [selection, setSelection] = useState(initialAssessmentId)
    const [search, setSearch] = useState("")
    const [campusFilter, setCampusFilter] = useState("")
    const [subjectFilter, setSubjectFilter] = useState("")
    const [assessmentSummaryFilter, setAssessmentSummaryFilter] = useState("all")
    const [dashboardFilter, setDashboardFilter] = useState({ statuses: initialStatuses, semesterId: initialSemesterId })
    const [changingAssessment, setChangingAssessment] = useState(chooseAssessment)

    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal)
            .then(setData)
            .catch((reason: unknown) => {
                if (!controller.signal.aborted)
                    setError(
                        reason instanceof Error
                            ? reason.message
                            : "Could not load demo records.",
                    )
            })
        return () => controller.abort()
    }, [])

    if (error)
        return (
            <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-4"
            >
                {error}
            </p>
        )
    if (!data) return <p role="status">Loading shared fictional records…</p>

    // Filters use mock course records; they do not grant access to another campus.
    const facultyCourses = data.courses.filter((course) => data.assessments.some((row) => row.course_id === course.id && row.faculty_id === "faculty-1"))
    const campuses = (data.campuses ?? []).filter((campus) => facultyCourses.some((course) => course.campus_id === campus.id))
    const visible = data.assessments.filter((row) => {
        if (row.faculty_id !== "faculty-1") return false
        if (chooseAssessment && ((dashboardFilter.semesterId && row.semester_id !== dashboardFilter.semesterId) || (dashboardFilter.statuses.length && !dashboardFilter.statuses.includes(row.status)))) return false
        const course = data.courses.find((c) => c.id === row.course_id)
        if (initialStep === "roster" && (
            (campusFilter && (course?.campus_id ?? "not-specified") !== campusFilter) ||
            (subjectFilter && course?.course_code.split(" ")[0] !== subjectFilter)
        )) return false
        const version = data.assignment_versions.find(
            (v) => v.id === row.assignment_version_id,
        )
        return `${course?.course_code} ${course?.name} ${row.task_title ?? ""} ${version?.payload.name}`
            .toLowerCase()
            .includes(search.toLowerCase())
    })

    // A search must never silently switch the report being reviewed.
    const assessment = data.assessments.find((row) => row.id === selection) ?? data.assessments[0]

    return (
        <div className={`faculty-workflow space-y-3 ${initialStep === "roster" ? "faculty-roster-workflow" : ""}`}>
            <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs">
                Generative AI mock data · Records come from Django. Draft edits are
                saved only in this browser for UI review.
            </p>
            {chooseAssessment && changingAssessment && (dashboardFilter.semesterId || dashboardFilter.statuses.length > 0) && <div className="faculty-dashboard-filter"><span>Dashboard filter: {data.semesters.find((term) => term.id === dashboardFilter.semesterId)?.label ?? "All semesters"}{dashboardFilter.statuses.length ? ` / ${dashboardFilter.statuses.map((status) => status.replaceAll("_", " ")).join(", ")}` : ""}</span><button type="button" onClick={() => setDashboardFilter({ semesterId: "", statuses: [] })}>Clear dashboard filter</button></div>}
            {initialStep === "roster" && (
                <div className="faculty-roster-filters flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3">
                    <label className="grid gap-1 text-sm font-medium">Campus
                        <select value={campusFilter} onChange={(event) => { setCampusFilter(event.target.value); setChangingAssessment(true) }} className="rounded-md border border-slate-300 bg-white px-3 py-2">
                            <option value="">All assigned campuses</option>
                            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
                            {facultyCourses.some((course) => !course.campus_id) && <option value="not-specified">Not specified</option>}
                        </select>
                    </label>
                    <label className="grid gap-1 text-sm font-medium">Subject
                        <select value={subjectFilter} onChange={(event) => { setSubjectFilter(event.target.value); setChangingAssessment(true) }} className="rounded-md border border-slate-300 bg-white px-3 py-2">
                            <option value="">CMPSC and SWENG</option>
                            <option value="CMPSC">CMPSC</option>
                            <option value="SWENG">SWENG</option>
                        </select>
                    </label>
                    <button type="button" className="rounded-md border border-slate-300 px-3 py-2 text-sm" onClick={() => { setCampusFilter(""); setSubjectFilter(""); setSearch(""); setChangingAssessment(true) }}>Clear filters</button>
                    {!changingAssessment && <button type="button" className="faculty-roster-change" onClick={() => setChangingAssessment(true)}><PortalIcon name="clipboard-list" />Choose another assessment</button>}
                    <span className="text-xs text-slate-600">Fictional course-campus assignments for UI testing.</span>
                </div>
            )}
            {!changingAssessment && initialStep !== "roster" && <button type="button" className={chooseAssessment ? "faculty-back-assessments" : "rounded-md border border-slate-300 px-3 py-2 text-sm"} onClick={() => setChangingAssessment(true)}>{chooseAssessment && <PortalIcon name="chevron-down" className="faculty-back-arrow" />}{chooseAssessment ? "Back to My Assessments" : "Choose another assessment"}</button>}
            {changingAssessment && (chooseAssessment && initialStep !== "roster" ? <FacultyAssessmentList summaryFilter={assessmentSummaryFilter} onSummaryFilter={setAssessmentSummaryFilter} data={data} assessments={visible} search={search} onSearch={setSearch} onSelect={(id) => { setSelection(id); setChangingAssessment(false) }} /> : <section aria-label="Choose an assessment" className="faculty-roster-chooser rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">Choose an assessment</h3>
                    <span className="text-sm text-slate-600">{visible.length} assessments</span>
                </div>
                <label className="mt-3 grid max-w-lg gap-1 text-sm">
                    Search your assessments
                    <input type="search" className="rounded-md border border-slate-300 p-2" placeholder="Course or assignment" value={search} onChange={(event) => setSearch(event.target.value)} />
                </label>
                <div className="mt-3 max-w-2xl"><AssessmentProgress statuses={visible.map((row) => row.status)} label="Shown assessment records" /></div>
                <ul aria-label="Assessment records" tabIndex={0} className="mt-3 grid max-h-[clamp(16rem,48dvh,36rem)] grid-cols-1 gap-3 overflow-y-auto pr-2 sm:grid-cols-2 min-[1400px]:grid-cols-3 [scrollbar-gutter:stable] [overscroll-behavior-y:contain]">
                    {visible.map((row) => (
                        <li key={row.id} className="flex min-w-0 flex-col items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                            <div>
                                <p className="font-medium">{row.task_title ?? data.assignment_versions.find((version) => version.id === row.assignment_version_id)?.payload.name}</p>
                                <p className="text-sm">{data.courses.find((course) => course.id === row.course_id)?.course_code} · {data.semesters.find((semester) => semester.id === row.semester_id)?.label} · {row.status.replaceAll("_", " ")}</p>
                                {initialStep === "roster" && <p className="text-sm text-slate-600">{data.campuses?.find((campus) => campus.id === data.courses.find((course) => course.id === row.course_id)?.campus_id)?.name ?? "Campus not specified"}</p>}
                                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold"><PortalIcon name="calendar-days" />Due <time dateTime={row.due_on}>{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${row.due_on}T12:00:00Z`))}</time></p>
                            </div>
                            <button type="button" className="mt-auto rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm" onClick={() => { setSelection(row.id); setChangingAssessment(false) }}>{initialStep === "roster" ? "View roster" : "Review report"}</button>
                        </li>
                    ))}
                </ul>
                {!visible.length && <p role="status">No assessments match your search or filters.</p>}
            </section>)}
            {assessment && (!chooseAssessment || selection) && (
                <div hidden={changingAssessment} className="faculty-report-host">
                <AssessmentReview
                    key={`${assessment.id}-${initialStep}`}
                    data={data}
                    assessment={assessment}
                    initialStep={initialStep}
                    onOpenRoster={onOpenRoster}
                />
                </div>
            )}
        </div>
    )
}

function AssessmentReview({
    data,
    assessment,
    initialStep,
    onOpenRoster,
}: {
    data: PortalData
    assessment: Assessment
    initialStep: Step
    onOpenRoster?: (assessmentId: string) => void
}) {
    const group = data.student_groups.find(
        (g) => g.id === assessment.student_group_id,
    )!
    const version = data.assignment_versions.find(
        (v) => v.id === assessment.assignment_version_id,
    )!
    const course = data.courses.find((c) => c.id === assessment.course_id)!
    const indicator = data.indicators.find(
        (i) => i.id === assessment.indicator_id,
    )!
    const criterion = version.payload.rubric.find(
        (c) => c.id === assessment.criterion_id,
    )
    const storageKey = `${data.metadata.dataset_id}:${assessment.id}`
    const [draft, setDraft] = useState<Draft>(() => {
        try {
            const saved = JSON.parse(
                sessionStorage.getItem(storageKey) ?? "null",
            ) as Draft | null
            if (
                saved &&
                typeof saved.explanation === "string" &&
                typeof saved.confirmed === "boolean" &&
                Array.isArray(saved.evidence)
            )
                return saved
        } catch {
            /* Start with fixture values if the browser draft is unavailable. */
        }
        return {
            explanation: assessment.faculty_explanation,
            confirmed: group.confirmed,
            evidence: assessment.evidence_ids,
        }
    })
    const [saveMessage, setSaveMessage] = useState("")
    const [generatingMode, setGeneratingMode] = useState<"preview" | "download" | null>(null)
    const [pdfPreview, setPdfPreview] = useState<{
        url: string
        inputKey: string
    } | null>(null)
    const pdfDialogRef = useRef<HTMLDialogElement>(null)
    const [editing, setEditing] = useState(false)
    const [rosterSearch, setRosterSearch] = useState("")
    const [rosterSummaryFilter, setRosterSummaryFilter] = useState("all")
    const stats = data.statistics[assessment.id]
    const evidence = data.evidence.filter(
        (e) => e.assessment_id === assessment.id,
    )
    const roster = data.enrollments.filter(
        (e) => e.course_id === assessment.course_id,
    )
    const visibleRoster = roster.filter((row) => {
        if (rosterSummaryFilter === "matched" && !(row.status === "active" && row.match_status === "matched")) return false
        if (rosterSummaryFilter === "unresolved" && row.status === "active" && row.match_status === "matched") return false
        if (rosterSummaryFilter === "group" && !group.student_ids.includes(row.student_id)) return false
        const student = data.students.find(
            (item) => item.id === row.student_id,
        )!
        return `${student.display_label} ${student.program_id}`
            .toLowerCase()
            .includes(rosterSearch.toLowerCase())
    })
    const selectedEvidence = evidence.filter((e) =>
        draft.evidence.includes(e.id),
    )
    const evidenceReady = ["high", "middle", "low"].every((band) => selectedEvidence.filter((item) => item.band === band && item.eligible).length === 1) && selectedEvidence.length === 3

    // Each input is one readiness check, not a measure of PDF/backend implementation.
    const checks = [Boolean(criterion && version.payload.use_rubric_for_grading), draft.confirmed, Boolean(stats?.total_students), evidenceReady]
    const readyChecks = checks.filter(Boolean).length
    const ready = Boolean(
        criterion &&
        version.payload.use_rubric_for_grading &&
        draft.confirmed &&
        stats?.total_students &&
        evidenceReady,
    )

    const reportInputKey = JSON.stringify([
        assessment.id,
        draft.explanation,
        draft.confirmed,
        [...draft.evidence].sort(),
    ])

    const visiblePdfPreview =
        ready && !editing && pdfPreview?.inputKey === reportInputKey
            ? pdfPreview.url
            : null

    useEffect(() => {
        return () => {
            if (pdfPreview) URL.revokeObjectURL(pdfPreview.url)
        }
    }, [pdfPreview])

    useEffect(() => {
        const dialog = pdfDialogRef.current
        if (!dialog) return

        if (visiblePdfPreview && !dialog.open) {
            dialog.showModal()
        } else if (!visiblePdfPreview && dialog.open) {
            dialog.close()
        }
    }, [visiblePdfPreview])

    // Only fictional data is supported. The backend checks selected IDs against
    // the selected assessment; it does not trust the browser's readiness state.

    function generateDemoFinalReport(mode: "preview" | "download") {
        if (!ready || generatingMode || editing) return

        const inputKey = reportInputKey
        const params = new URLSearchParams({
            assessment_id: assessment.id,
            explanation: draft.explanation,
        })
        selectedEvidence.forEach((item) => params.append("evidence_id", item.id))

        setGeneratingMode(mode)

        fetch(`/api/demo/final-instrument-demo/?${params}`)
            .then(async (response) => {
                if (!response.ok) {
                    const error = await response.json().catch(() => ({})) as {
                        error?: string
                    }
                    throw new Error(error.error ?? "Could not generate demo report.")
                }
                return response.blob()
            })
            .then((blob) => {
                const url = URL.createObjectURL(blob)

                if (mode === "preview") {
                    setPdfPreview({ url, inputKey })
                    setSaveMessage("Fictional demonstration report preview generated.")
                } else {
                    const link = document.createElement("a")
                    link.href = url
                    link.download = `fictional_final_instrument_${assessment.id}.pdf`
                    document.body.append(link)
                    link.click()
                    link.remove()
                    setTimeout(() => URL.revokeObjectURL(url), 1000)

                    setSaveMessage(
                        "Fictional demonstration report generated; no original Canvas attachments were used."
                    )
                }
            })
            .catch((reason: unknown) => {
                setSaveMessage(
                    reason instanceof Error
                        ? reason.message
                        : "Could not generate demo report."
                )
            })
            .finally(() => setGeneratingMode(null))
    }


    // !!! TODO (backend): Save drafts/confirmation through an authenticated Django API.
    // Keep submitted versions unchanged and create a new report revision for later edits. [SD]
    function saveDraft() {
        try {
            sessionStorage.setItem(storageKey, JSON.stringify(draft))
            recordDemoActivity({ actor: data.users.find((user) => user.id === "faculty-1")?.name ?? "Unknown user", title: initialStep === "roster" ? "Demo group confirmation saved" : "Demo report draft saved", description: `${course.course_code} · ${version.payload.name} · Browser-only preview save`, roles: ["faculty", "coordinator", "admin"], kind: "draft", entity_id: assessment.id })
            setSaveMessage("Preview draft saved in this browser tab.")
            return true
        } catch {
            setSaveMessage(
                "The browser could not save this preview draft. Keep this page open to retain edits.",
            )
            return false
        }
    }

    const rosterPanel = (
            <section className="faculty-roster-panel space-y-2 rounded-lg border border-slate-200 p-3">
                <h3 className="faculty-roster-heading font-semibold"><PortalIcon name="users" />
                    Confirm student group and review roster
                    {rosterSummaryFilter !== "all" && <><span className="faculty-roster-filter-label">{rosterSummaryFilter === "matched" ? "Active and matched" : rosterSummaryFilter === "unresolved" ? "Unresolved or inactive" : "Assessment group"}</span><button type="button" className="faculty-roster-filter-clear" onClick={() => setRosterSummaryFilter("all")}>Clear summary filter</button></>}
                </h3>
                <p className="faculty-roster-source text-sm">
                    Source: fictional university roster · Group:{" "}
                    {group.program_id}. LionPath access is unconfirmed;
                    CSV/Excel upload remains the fallback.
                </p>

                <label className="grid max-w-md gap-1 text-sm">
                    Search roster
                    <input
                        type="search"
                        value={rosterSearch}
                        onChange={(e) => setRosterSearch(e.target.value)}
                        placeholder="Student label or program"
                        className="w-full min-w-0 rounded-md border border-slate-300 p-2"
                    />
                </label>
                <div role="region" aria-label="Student roster" tabIndex={0} className="faculty-roster-table max-h-[38dvh] overflow-auto [scrollbar-gutter:stable]">
                    <table className="w-full text-left text-sm">
                        <caption className="sr-only">
                            Fictional course roster
                        </caption>
                        <thead className="sticky top-0 bg-slate-100">
                            <tr>
                                <th className="p-2">Student</th>
                                <th>Program</th>
                                <th>Section</th>
                                <th>Enrollment</th>
                                <th>Matching</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleRoster.map((row) => {
                                const student = data.students.find(
                                    (s) => s.id === row.student_id,
                                )!
                                return (
                                    <tr
                                        key={row.id}
                                        className="border-t border-slate-200"
                                    >
                                        <td className="p-2">
                                            {student.display_label}
                                        </td>
                                        <td>{student.program_id}</td>
                                        <td>
                                            {
                                                data.sections.find(
                                                    (s) =>
                                                        s.id === row.section_id,
                                                )?.section_code
                                            }
                                        </td>
                                        <td><span className={`faculty-roster-badge ${row.status === "active" ? "faculty-roster-good" : "faculty-roster-warning"}`}>{row.status}</span></td>
                                        <td><span className={`faculty-roster-badge ${row.match_status === "matched" ? "faculty-roster-good" : "faculty-roster-warning"}`}>{row.match_status}</span></td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
                <p role="status" className="text-sm">
                    {visibleRoster.length
                        ? `Showing ${visibleRoster.length} of ${roster.length} roster records.`
                        : "No roster records match your search."}
                </p>
                <p className="text-sm">
                    {group.student_ids.length} students in the proposed{" "}
                    {group.program_id} group. Unresolved or inactive entries are
                    excluded from result calculations.
                </p>
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={draft.confirmed}
                        onChange={(e) => {
                            setDraft({
                                ...draft,
                                confirmed: e.target.checked,
                            })
                            setSaveMessage("")
                        }}
                    />
                    I have verified this fictional group.
                </label>
                <button
                    type="button"
                    disabled
                    className="rounded-md border p-2 opacity-60"
                >
                    Upload CSV/Excel roster — parser pending
                </button>
            </section>
    )
    if (initialStep === "roster") return (
        <div className="faculty-roster-review space-y-3">
            <div className="faculty-roster-metadata rounded-lg bg-slate-50 p-3">
                <h3 className="font-semibold">{course.course_code} · {course.name}</h3>
                <p className="text-sm">{data.semesters.find((semester) => semester.id === assessment.semester_id)?.label} · {roster.length} roster records · Fictional data</p>
            </div>
            <div className="faculty-summary-grid" aria-label="Roster summary">{[
                { label: "Roster records", count: roster.length, icon: "users", tone: "blue" },
                { label: "Active matched", count: roster.filter((row) => row.match_status === "matched" && row.status === "active").length, icon: "circle-check", tone: "teal" },
                { label: "Unresolved / inactive", count: roster.filter((row) => row.match_status !== "matched" || row.status !== "active").length, icon: "circle-exclamation-point", tone: "amber" },
                { label: "Assessment group", count: group.student_ids.length, icon: "graduation-cap", tone: "violet" },
            ].map((item) => <button type="button" key={item.label} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={rosterSummaryFilter === (item.tone === "blue" ? "all" : item.tone === "teal" ? "matched" : item.tone === "amber" ? "unresolved" : "group")} onClick={() => setRosterSummaryFilter(item.tone === "blue" ? "all" : item.tone === "teal" ? "matched" : item.tone === "amber" ? "unresolved" : "group")} className={`faculty-summary-card faculty-summary-${item.tone}`}><span className="faculty-summary-icon"><PortalIcon name={item.icon} /></span><div><strong>{item.count}</strong><span className="faculty-metric-label">{item.label}</span></div></button>)}</div>
            {rosterPanel}
            <div className="faculty-roster-actions flex flex-wrap items-center gap-3">
                <button type="button" onClick={saveDraft} className="rounded-md border border-slate-300 px-3 py-2 text-sm">Save confirmation in this browser tab</button><PendingAction label="Refresh roster from approved source" /><PendingAction label="Save roster confirmation to server" />
                <p role="status" className="text-sm">{saveMessage}</p>
            </div>
        </div>
    )

    // Keep report sections together on desktop and stack them on narrow screens.
    const card = "faculty-report-card min-w-0 overflow-hidden rounded-lg border border-slate-300 bg-white"
    const heading = "faculty-report-heading flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-base font-bold"
    return (
        <div className="faculty-report-review">
            <div className="faculty-report-metadata flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-3">
                <div>
                    <h3 className="font-bold">{version.payload.name}</h3>
                    <p className="text-sm">{course.course_code} · {data.semesters.find((semester) => semester.id === assessment.semester_id)?.label} · PI {indicator.code} · Saved revision {version.revision_number}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold">{assessment.status.replaceAll("_", " ")}</span>

                    {/* !!! TODO (Canvas): Refresh through the approved read-only connector, save a new source
                        revision, and let faculty review it before updating this report's pinned version.
                        Preserve draft edits and earlier submitted report versions. [SD] */}
                    <button type="button" disabled aria-describedby="canvas-refresh-status" className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-500"><PortalIcon name="clock" />Refresh from Canvas — pending</button>
                    <span id="canvas-refresh-status" className="text-xs text-slate-600">Live Canvas connection not available yet.</span>
                </div>
            </div>

            <p className="faculty-report-guidance rounded-md bg-slate-50 px-3 py-2 text-sm">{editing ? "Edit the portal explanation and evidence below, then save and return to review." : "Review the report information below. Correct scores or rubric details in Canvas; review student membership on View roster."} <span className="font-medium">Demo PDF preview and download use fictional data.</span></p>
            <div role="region" aria-label="Final Instrument Report review" tabIndex={0} className="faculty-report-region overflow-x-auto pb-1">
                <div className="faculty-report-grid grid min-w-0 grid-cols-2 items-stretch gap-3">
                    <section className={card} aria-labelledby="report-pi-heading">
                        <h3 id="report-pi-heading" className={heading}><PortalIcon name="chart-no-axes-column" />PI Results</h3>
                        <div className="faculty-report-card-body space-y-3 p-4">
                            {stats ? <>
                                <p className="text-sm"><strong>{stats.total_students}</strong> assessed students · Average <strong>{stats.mean_score ?? "Unavailable"}{criterion ? ` / ${criterion.points}` : ""}</strong> · Median {stats.median_score ?? "Unavailable"}</p>
                                <div className="space-y-2" aria-label="PI performance distribution">
                                    {[...stats.distribution].reverse().map((level) => <div key={level.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)_4rem] items-center gap-2 text-sm">
                                        <span className="font-medium">{level.label}</span>
                                        <progress max={100} value={level.percentage} className="h-3 w-full accent-blue-800" aria-label={`${level.label}: ${level.student_count} students, ${level.percentage.toFixed(1)} percent`} />
                                        <span className="text-right tabular-nums">{level.student_count} ({level.percentage.toFixed(0)}%)</span>
                                    </div>)}
                                </div>
                                <p className="text-xs text-slate-600">Zero scores count. Missing and excused results are excluded.</p>
                            </> : <p role="status" className="text-sm">No rubric results available for this assessment.</p>}
                        </div>
                    </section>

                    <section className={card} aria-labelledby="report-rubric-heading">
                        <h3 id="report-rubric-heading" className={heading}><PortalIcon name="clipboard-list" />Rubric &amp; Student Group</h3>
                        <div role="region" aria-label="Rubric and group information" tabIndex={0} className="faculty-report-card-body max-h-[29dvh] space-y-2 overflow-y-auto p-4">
                            {criterion ? <>
                                <h4 className="font-semibold">{criterion.description}</h4>
                                <p className="text-sm">Maximum: {criterion.points} points · Grading rubric: {version.payload.use_rubric_for_grading ? "Yes" : "No"}</p>
                                <ul className="flex flex-wrap gap-2">{criterion.ratings.map((rating) => <li key={rating.id} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs">{rating.description}: <strong>{rating.points}</strong></li>)}</ul>
                            </> : <p role="status" className="text-sm">Rubric missing. Configure it in Canvas before reporting.</p>}
                            <div className="space-y-2 border-t border-slate-200 pt-2">
                                <p className="text-sm">{data.programs.find((program) => program.id === group.program_id)?.name ?? group.program_id} · {group.student_ids.length} students</p>
                                <p className="text-sm font-medium">{draft.confirmed ? "Group verified" : "Group verification needed"}</p>
                                <p className="text-xs text-slate-600">Inactive and unresolved matches are excluded. Changes belong on View roster.</p>
                                {onOpenRoster && !editing && <button type="button" className="rounded border border-slate-300 px-2 py-1 text-xs" onClick={() => onOpenRoster(assessment.id)}>Review roster</button>}
                            </div>
                            <div className="border-t border-slate-200 pt-2"><h4 className="text-xs font-semibold">Assignment instructions</h4><p className="text-xs text-slate-600">{version.payload.description.replace(/<[^>]*>/g, "")}</p></div>
                        </div>
                    </section>

                    <section className={card} aria-labelledby="report-explanation-heading">
                        <h3 id="report-explanation-heading" className={heading}><PortalIcon name="file-text" />Faculty Explanation</h3>
                        <div className="faculty-report-card-body space-y-2 p-4">
                            {editing ? <label className="block"><span className="mb-1 block text-xs font-medium">Faculty explanation (optional in this demo)</span><textarea aria-label="Faculty explanation" rows={4} value={draft.explanation} onChange={(event) => { setDraft({ ...draft, explanation: event.target.value }); setSaveMessage("") }} className="w-full rounded-md border border-slate-300 p-3 text-sm" /></label> : <p className="whitespace-pre-wrap text-sm">{draft.explanation || "No faculty explanation added."}</p>}

                            {/* !!! TODO (requirements): Confirm explanation requirements against the approved report template.
                                Do not treat the team's demo field as a universal mandatory requirement. [SD] */}
                            <p className="text-xs text-slate-600">Scores and rubric are read-only. Correct them in Canvas. Live refresh is pending.</p>
                        </div>
                    </section>

                    <section className={card} aria-labelledby="report-evidence-heading">
                        <h3 id="report-evidence-heading" className={heading}><PortalIcon name="file-text" />Student Evidence</h3>

                        {/* !!! TODO (integration): Retrieve approved files/feedback from the selected saved version.
                            Current evidence is fictional text, not actual downloadable student work. [SD] */}
                        <EvidenceSelector data={data} evidence={evidence} selectedIds={draft.evidence} editing={editing} onChange={(ids) => { setDraft({ ...draft, evidence: ids }); setSaveMessage("") }} />
                    </section>
                </div>
            </div>

            {/* The demo Final Instrument Report can be previewed in a modal.
                Saving finalized reports and preserving submitted versions remain pending. */}
            <section aria-label="Report readiness and actions" className="faculty-report-actions rounded-lg border border-slate-300 bg-slate-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-semibold">{readyChecks} of {checks.length} input checks ready</p>
                        <p className="text-xs">{criterion && version.payload.use_rubric_for_grading ? "Rubric available" : "Grading rubric missing"} · {draft.confirmed ? "Group confirmed" : "Verify group"} · {stats?.total_students ?? 0} assessed · {selectedEvidence.length} examples selected · {draft.explanation.trim() ? "Explanation added" : "No optional explanation"}</p>
                        <progress max={checks.length} value={readyChecks} className="h-2 w-full max-w-md accent-blue-800" aria-label="Report input checks ready" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {editing ? (
                            <button
                                type="button"
                                onClick={() => {
                                    if (saveDraft()) setEditing(false)
                                }}
                                className="rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-semibold"
                            >
                                Save Draft &amp; Return to Review
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setPdfPreview(null)
                                    setEditing(true)
                                    setSaveMessage("")
                                }}
                                className="rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-semibold"
                            >
                                Edit report details
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={!ready || editing || generatingMode !== null}
                            onClick={() => generateDemoFinalReport("preview")}
                            className="rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-60"
                        >
                            {generatingMode === "preview" ? "Generating preview…" : "Preview combined PDF"}
                        </button>
                        <PendingAction label="Save draft to server" />
                        <PendingAction label="Submit for peer review" />
                        <PendingAction label="Archive finalized report" />
                        <button 
                            type="button"
                            disabled={!ready || editing || generatingMode !== null}
                            onClick={() => generateDemoFinalReport("download")}
                            className="rounded-md bg-blue-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                            title="Development-only PDF using fictional student-work previews">{generatingMode === "download" ? "Generating demo PDF…" : "Generate Demo Final Instrument Report PDF"}
                        </button>
                    </div>
                </div>
                <p role="status" className="mt-2 text-xs text-slate-600">{saveMessage || (ready ? "Inputs ready for review." : "Complete the missing inputs before generation.")}</p>
                <p className="mt-1 text-xs text-slate-600">Draft saving is browser-only. Demo PDFs use generated fictional work, not original Canvas files. Production report generation with original Canvas files and archive saving remain pending.</p>
            </section>

            <dialog
                ref={pdfDialogRef}
                aria-labelledby="final-report-preview-title"
                onClose={() => setPdfPreview(null)}
                className="m-auto h-[90dvh] w-[min(70rem,96vw)] max-h-[90dvh] max-w-none overflow-hidden rounded-xl border border-slate-300 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/40"
            >
                <div className="flex h-full min-h-0 flex-col">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4">
                        <h3
                            id="final-report-preview-title"
                            className="font-semibold"
                        >
                            Final Instrument Report Preview
                        </h3>
                        <button
                            type="button"
                            onClick={() => pdfDialogRef.current?.close()}
                            className="rounded border border-slate-300 bg-white px-3 py-1 text-sm"
                        >
                            Close
                        </button>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
                        <p className="rounded bg-blue-50 p-2 text-xs">
                            Fictional assessment data and generated student work.
                            Original Canvas attachments are not included.
                        </p>

                        {visiblePdfPreview && (
                            <>
                                <div className="flex flex-wrap items-center gap-3 text-sm">
                                    <a
                                        href={visiblePdfPreview}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-blue-800 underline"
                                    >
                                        Open PDF in new tab
                                    </a>

                                    <a
                                        href={visiblePdfPreview}
                                        download={`fictional_final_instrument_${assessment.id}.pdf`}
                                        className="text-blue-800 underline"
                                    >
                                        Download PDF
                                    </a>

                                    <span className="text-xs text-slate-600">
                                        If the preview is blank, open or download the PDF.
                                    </span>
                                </div>

                                <iframe
                                    src={visiblePdfPreview}
                                    title="Final Instrument Report PDF"
                                    className="min-h-0 w-full flex-1 rounded border border-slate-300 bg-slate-100"
                                />
                            </>
                        )}
                    </div>
                </div>
            </dialog>

        </div>
    )
}
