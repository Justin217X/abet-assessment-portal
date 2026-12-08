/**
 * File: FacultyRecordBrowser.tsx
 * Purpose: Shows demo reports, peer-review feedback, and saved report details.
 *
 * !!! Demo review feedback already saves to Django. Saved report PDF retrieval is still pending. [SD]
 *
 * !!! TODO:
 * - Replace fixed faculty-1 filters with the signed-in user's records.
 * - api/portalData.ts: Replace demo loading and review-saving URLs with real APIs.
 * - Django: Check the assigned reviewer and exact report version before saving feedback.
 * - Connect saved PDF preview and download buttons to authorized report files.
 * - Connect Create revised report without changing the earlier submitted version.
 * - Keep the existing demo feedback saving working while adding production support.
 * [SD]
 *
 * Summary buttons filter peer reviews. The list scrolls separately from
 * the selected review and its feedback form.
 */

import { PendingAction } from "../../../components/PendingAction"
import { useEffect, useState } from "react"
import { loadPortalData } from "../../../api/portalData"
import { savePeerReview } from "../../../api/peerReviews"
import type { PortalData } from "../../../api/portalData"
import { StatusProgress } from "../../../components/StatusProgress"
import { PortalIcon } from "../../../components/PortalIcon"

type Props = { kind: "reviews" | "archive"; initialSemesterId?: string; pendingOnly?: boolean }

export function FacultyRecordBrowser({ kind, initialSemesterId = "", pendingOnly = false }: Props) {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [search, setSearch] = useState("")
    const [selection, setSelection] = useState("")
    const [comments, setComments] = useState<Record<string, string>>({})
    const [saveMessage, setSaveMessage] = useState("")
    const [saving, setSaving] = useState(false)
    const [reviewScope, setReviewScope] = useState<"assigned" | "feedback">("assigned")
    const [dashboardScope, setDashboardScope] = useState({ semesterId: initialSemesterId, pendingOnly })
    const [summaryFilter, setSummaryFilter] = useState("all")
    const isReview = kind === "reviews"
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load records.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert" className="rounded-lg bg-red-50 p-3">{error}</p>
    if (!data) return <p role="status">Loading fictional records…</p>

    const rows = data.reports.flatMap((report) => {
        const assessment = data.assessments.find((row) => row.id === report.assessment_id)
        if (!assessment || (dashboardScope.semesterId && assessment.semester_id !== dashboardScope.semesterId)) return []
        const version = data.assignment_versions.find((row) => row.id === report.assignment_version_id)
        const course = data.courses.find((row) => row.id === assessment.course_id)
        const semester = data.semesters.find((row) => row.id === assessment.semester_id)
        if ((!isReview || reviewScope === "feedback") && assessment.faculty_id !== "faculty-1") return []
        const review = data.peer_reviews.find((row) => row.report_id === report.id && (!isReview || reviewScope === "feedback" || row.reviewer_id === "faculty-1"))
        if (!version || !course || !semester || (isReview && !review) || (isReview && reviewScope === "assigned" && dashboardScope.pendingOnly && review?.status === "completed")) return []
        const reviewer = data.users.find((row) => row.id === review?.reviewer_id)
        return [{ id: isReview ? review!.id : report.id, report, assessment, version, course, semester, review, reviewer }]
    }).sort((a, b) => isReview
        ? Number(a.review?.status === "completed") - Number(b.review?.status === "completed") || (a.review?.due_on ?? "").localeCompare(b.review?.due_on ?? "")
        : b.report.generated_at.localeCompare(a.report.generated_at))
    const visible = rows.filter((row) => (!isReview || summaryFilter === "all" || (summaryFilter === "pending" ? row.review?.status !== "completed" : summaryFilter === "complete" ? row.review?.status === "completed" : Boolean(row.review?.feedback.trim()))) && `${row.version.payload.name} ${row.course.course_code} ${row.semester.label} ${row.review?.status ?? ""} ${row.report.status} ${row.reviewer?.name ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()))

    // Search filters the list without silently switching the selected record.
    const selected = rows.find((row) => row.id === selection)

    // Save feedback through the working demo API. Production access is still pending.
    async function saveReview(complete: boolean) {
        if (!selected?.review) return
        setSaving(true); setSaveMessage("")
        try {
            await savePeerReview(selected.review.id, comments[selected.review.id] ?? selected.review.feedback, complete || selected.review.status === "completed" ? "completed" : "assigned")
            setData(await loadPortalData(new AbortController().signal))
            setSaveMessage("Review saved in the local Django database.")
        } catch (reason) { setSaveMessage(reason instanceof Error ? reason.message : "Could not save the review.") }
        finally { setSaving(false) }
    }
    return <div className={`space-y-3 ${isReview ? "faculty-peer-browser" : ""}`}>
        <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm">Generative AI mock data from Django · {isReview ? reviewScope === "assigned" ? "Reviews assigned to you to complete. These are other faculty members’ reports." : "Feedback from reviewers on your own reports." : "Submitted and archived report versions. Sample PDF files have not been generated."}</p>
        {isReview && (dashboardScope.semesterId || dashboardScope.pendingOnly) && <div className="faculty-dashboard-filter"><span>Dashboard filter: {data.semesters.find((term) => term.id === dashboardScope.semesterId)?.label ?? "All semesters"}{dashboardScope.pendingOnly && reviewScope === "assigned" ? " / Pending reviews" : ""}</span><button type="button" onClick={() => setDashboardScope({ semesterId: "", pendingOnly: false })}>Clear dashboard filter</button></div>}
        {isReview && <div className="flex flex-wrap gap-2" aria-label="Peer review categories">{(["assigned", "feedback"] as const).map((scope) => <button type="button" key={scope} aria-pressed={reviewScope === scope} onClick={() => { setReviewScope(scope); setSummaryFilter("all"); setSelection(""); setSearch("") }} className={`rounded-md border px-3 py-2 text-sm ${reviewScope === scope ? "border-blue-800 bg-blue-800 text-white" : "border-slate-300 bg-white"}`}>{scope === "assigned" ? "Assigned to me" : "Feedback on my reports"}</button>)}</div>}
        {isReview ? <div className="faculty-summary-grid" aria-label="Peer review summary">{[
            { label: "Reviews in this category", count: rows.length, tone: "blue", icon: "users" },
            { label: "Pending reviews", count: rows.filter((row) => row.review?.status !== "completed").length, tone: "amber", icon: "clock" },
            { label: "Completed reviews", count: rows.filter((row) => row.review?.status === "completed").length, tone: "teal", icon: "circle-check" },
            { label: "With written feedback", count: rows.filter((row) => row.review?.feedback.trim()).length, tone: "violet", icon: "file-text" },
        ].map((item) => <button type="button" key={item.label} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summaryFilter === (item.tone === "blue" ? "all" : item.tone === "amber" ? "pending" : item.tone === "teal" ? "complete" : "feedback")} onClick={() => { setSummaryFilter(item.tone === "blue" ? "all" : item.tone === "amber" ? "pending" : item.tone === "teal" ? "complete" : "feedback"); setSelection("") }} className={`faculty-summary-card faculty-summary-${item.tone}`}>
            {item.tone === "teal" ? <div className="faculty-progress-ring" role="progressbar" aria-label="Peer review completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={rows.length ? Math.round(item.count / rows.length * 100) : undefined} aria-valuetext={`${item.count} of ${rows.length} reviews completed`}>
                <svg viewBox="0 0 44 44" aria-hidden="true"><circle className="faculty-ring-track" cx="22" cy="22" r="18" /><circle className="faculty-ring-value" cx="22" cy="22" r="18" pathLength="100" strokeDasharray={`${rows.length ? item.count / rows.length * 100 : 0} 100`} /></svg><span>{rows.length ? `${Math.round(item.count / rows.length * 100)}%` : "--"}</span>
            </div> : <span className="faculty-summary-icon"><PortalIcon name={item.icon} /></span>}
            <div><strong>{item.count}</strong><span className="faculty-metric-label">{item.label}</span></div>
        </button>)}</div> : <>
        <div className="rounded-lg border border-blue-200 p-3">
            <StatusProgress label={isReview ? "Peer review progress" : "Report archive status"} complete={rows.filter((row) => isReview ? row.review?.status === "completed" : row.report.status === "archived").length} completeLabel={isReview ? "reviews completed" : "report records archived"} segments={[
                { label: isReview ? "Completed" : "Archived", count: rows.filter((row) => isReview ? row.review?.status === "completed" : row.report.status === "archived").length, tone: "complete" },
                { label: isReview ? "Pending" : "Submitted", count: rows.filter((row) => isReview ? row.review?.status !== "completed" : row.report.status !== "archived").length, tone: "review" },
            ]} />
        </div>
        </>}
        {isReview && summaryFilter !== "all" && <div className="faculty-dashboard-filter"><span>Summary filter: {summaryFilter === "pending" ? "Pending reviews" : summaryFilter === "complete" ? "Completed reviews" : "Reviews with written feedback"}</span><button type="button" onClick={() => setSummaryFilter("all")}>Clear summary filter</button></div>}
        <div className="faculty-record-tools flex flex-wrap items-end justify-between gap-3">
            <label className="grid w-full max-w-lg gap-1 text-sm font-medium">{isReview ? "Search peer reviews" : "Search report archive"}<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Course, assignment, semester or status" className="min-w-0 rounded-md border border-slate-300 px-3 py-2" /></label>
            <p role="status" className="text-sm">{visible.length} of {rows.length} records</p>
        </div>
        <div className="faculty-record-layout grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)]">
            <div role="region" aria-label={isReview ? "Peer review records" : "Report archive records"} tabIndex={0} className="max-h-[48dvh] overflow-y-auto pr-2 [scrollbar-gutter:stable]">
                {isReview && <h3 className="faculty-peer-list-heading"><PortalIcon name="users" />{reviewScope === "assigned" ? "Assigned reviews" : "Feedback on my reports"}<span>{visible.length} records</span></h3>}
                <ul className="grid gap-3 sm:grid-cols-2">
                    {visible.map((row) => <li key={row.id} className={`flex min-w-0 flex-col items-start gap-2 rounded-lg border p-3 ${selection === row.id ? "border-blue-700 bg-blue-50" : "border-slate-200 bg-white"}`}>
                        {isReview && <span className={`faculty-peer-status ${row.review?.status === "completed" ? "faculty-peer-complete" : "faculty-peer-pending"}`}>{row.review?.status.replaceAll("_", " ")}</span>}
                        <p className="font-semibold">{row.version.payload.name}</p>
                        <p className="text-sm">{row.course.course_code} · {row.semester.label}</p>
                        <p className="text-sm">Report version {row.report.report_version} · {isReview ? row.review!.status.replaceAll("_", " ") : row.report.status.replaceAll("_", " ")}</p>
                        <p className="text-xs text-slate-600">{isReview ? `Reviewer: ${row.reviewer?.name ?? "Unassigned"} · Due ${row.review!.due_on}` : `Saved ${row.report.generated_at.slice(0, 10)}`}</p>
                        <button type="button" aria-pressed={selection === row.id} onClick={() => setSelection(row.id)} className="mt-auto inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-1.5 text-sm"><PortalIcon name="file-text" />{isReview ? "View review" : "View report details"}</button>
                    </li>)}
                </ul>
                {!visible.length && <p className="p-3 text-sm">No records match your search.</p>}
            </div>
            <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white" aria-label="Selected record details">
                <h3 className="bg-blue-50 px-4 py-3 font-semibold">{isReview && <PortalIcon name="file-text" />}{isReview ? "Peer review details" : "Saved report details"}</h3>
                {selected ? <div className="max-h-[48dvh] space-y-3 overflow-y-auto p-4">
                    <h4 className="font-semibold">{selected.version.payload.name}</h4>
                    <p className="text-sm">{selected.course.course_code} · {selected.semester.label} · Saved source revision {selected.version.revision_number}</p>
                    <p className="text-sm">Report version {selected.report.report_version} · {selected.report.status}</p>
                    {isReview && <section className="space-y-2 rounded-md border border-slate-200 p-3" aria-label="Peer review documents">
                        <h4 className="font-semibold">Report and supporting documents</h4>
                        <p className="break-all text-xs text-slate-600">{selected.report.filename} · Submitted version {selected.report.report_version}</p>
                        {/* !!! TODO: Open the exact submitted PDF and evidence files after checking reviewer access. [SD] */}
                        <div className="flex flex-wrap gap-2">
                            <PendingAction label="Preview report" />
                            <PendingAction label="Download report" />
                            <PendingAction label="View supporting evidence" />
                        </div>
                        <p className="text-xs text-slate-600">Document viewing is not connected yet. Feedback saving and completion are demo actions; this is not a complete document-review workflow.</p>
                    </section>}
                    {isReview && reviewScope === "assigned" && selected.review && <div className="space-y-2 rounded-md border border-blue-200 p-3">
                        <label className="grid gap-1 text-sm font-medium">Your review feedback<textarea rows={3} maxLength={10000} value={comments[selected.review.id] ?? selected.review.feedback} onChange={(event) => setComments({ ...comments, [selected.review!.id]: event.target.value })} className="rounded-md border border-slate-300 bg-white p-2" /></label>
                        <div className="flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={() => saveReview(false)} className="rounded-md border px-3 py-2 text-sm">Save feedback</button><button type="button" disabled={saving || selected.review.status === "completed"} onClick={() => saveReview(true)} className="rounded-md bg-blue-800 px-3 py-2 text-sm text-white disabled:opacity-50">Complete review</button></div>
                        <p role="status" className="text-sm">{saveMessage}</p>
                    </div>}
                    {isReview && <div className="rounded-md border border-teal-200 bg-teal-50 p-3">
                        <h4 className="font-semibold">{selected.reviewer?.name} · {selected.review!.status}</h4>
                        <p className="mt-2 text-sm">{selected.review!.feedback || "Review assigned. No feedback has been submitted yet."}</p>
                    </div>}
                    <div className="rounded-md border border-slate-200 p-3 text-sm">
                        <h4 className="font-semibold">Report contents</h4>
                        <p className="mt-1">PI results, rubric, assignment instructions, student evidence and feedback.</p>
                        <p className="mt-2">{data.evidence.filter((item) => item.assessment_id === selected.assessment.id).length} linked fictional evidence examples.</p>
                    </div>
                    <p className="break-all text-sm">{selected.report.filename}</p>
                    <div className="flex flex-wrap gap-2">{!isReview && <><PendingAction label="Preview saved report PDF" /><PendingAction label="Download report" /></>}{isReview && reviewScope !== "assigned" && <PendingAction label="Create revised report" />}</div>
                    <p className="text-xs text-slate-600">Demo review saves use Django. Production access checks, report PDF retrieval and notifications remain pending.</p>
                </div> : <p className="p-4 text-sm text-slate-600">Select a record to see its saved version and {isReview ? "review feedback" : "report information"} here.</p>}
            </section>
        </div>
    </div>
}
