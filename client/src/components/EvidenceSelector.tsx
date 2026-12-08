/**
 * File: EvidenceSelector.tsx
 * Purpose: Displays high, middle, and low student-work examples and lets
 * faculty choose alternative fictional examples while editing a report.
 *
 * !!! Original graded-file uploads and live Canvas attachments are not connected. [SD]
 * !!! Suggested ordering is a demo convenience, not an approved automatic-selection rule. [SD]
 *
 * !!! TODO: Use real approved attachments and save selections to Django. [SD]
 */

import { useEffect, useRef, useState } from "react"
import type { PortalData } from "../api/portalData"
import { PortalIcon } from "./PortalIcon"
import { MockEvidencePdfPreview } from "./MockEvidencePdfPreview"

// Reuse the evidence record structure defined by the shared portal API.
type Evidence = PortalData["evidence"][number]

// The parent supplies evidence, selected IDs, edit mode, and the selection update handler.
type Props = { data: PortalData; evidence: Evidence[]; selectedIds: string[]; editing: boolean; onChange: (ids: string[]) => void }
export function EvidenceSelector({ data, evidence, selectedIds, editing, onChange }: Props) {

    // Track the PDF being previewed, the category being chosen, and search text.
    const [work, setWork] = useState<Evidence | null>(null)
    const [band, setBand] = useState<string | null>(null)
    const [search, setSearch] = useState("")

    // Reference the native dialog so React state can open or close it.
    const dialog = useRef<HTMLDialogElement>(null)
    const showing = Boolean(work || band)

    // Show the dialog when either a preview or category picker is active.
    useEffect(() => {
        if (showing && dialog.current && !dialog.current.open) dialog.current.showModal()
        if (!showing && dialog.current?.open) dialog.current.close()
    }, [showing])

    // Use the fictional student label, falling back to the ID if no match exists.
    const studentName = (id: string) => data.students.find((student) => student.id === id)?.display_label ?? id

    // Resolve the parent's selected IDs into evidence records.
    const selected = evidence.filter((item) => selectedIds.includes(item.id))

    // Limit choices to eligible examples for the active category.
    // Suggested items come first, followed by high scores descending or low scores ascending.
    // Middle examples otherwise retain their incoming order.
    const candidates = evidence.filter((item) => item.band === band && item.eligible).sort((a, b) => Number(b.suggested) - Number(a.suggested) || (band === "high" ? (b.criterion_score ?? 0) - (a.criterion_score ?? 0) : band === "low" ? (a.criterion_score ?? 0) - (b.criterion_score ?? 0) : 0))

    // Search the candidate list by student label or rubric score.
    const visible = candidates.filter((item) => `${studentName(item.student_id)} ${item.criterion_score}`.toLowerCase().includes(search.trim().toLowerCase()))

    // !!! TODO (sponsor review): Confirm selection rules for tied scores and team submissions. [SD]
    // Do not infer a restriction requiring three different student identities.
    // Replace only the selected category and preserve choices in the other categories.
    // !!! onChange updates the parent; this component does not save selections to Django. [SD]
    function choose(item: Evidence) {
        const otherBands = selected.filter((row) => row.band !== item.band)
        onChange([...otherBands.map((row) => row.id), item.id])
        setWork(null); setBand(null); setSearch("")
    }

    // Show a readable fallback when either part of the rubric score is missing.
    const score = (item: Evidence) => item.criterion_score === null || item.criterion_max === null ? "Rubric score unavailable" : `Rubric score: ${item.criterion_score}/${item.criterion_max}`

    // Clear preview and picker state when closing the dialog.
    function close() { setWork(null); setBand(null); setSearch("") }
    return <>
        <div role="region" aria-label="Student evidence examples" tabIndex={0} className="max-h-[32dvh] divide-y divide-slate-200 overflow-y-auto px-4 [scrollbar-gutter:stable]">
            <p className="pt-2 text-xs text-slate-600">Include three graded work samples showing varied performance, with grading comments where needed. File uploads are pending; the picker uses fictional examples for UI review.</p>

            {/* Display one selection slot per performance category. */}
            {["high", "middle", "low"].map((level) => {
                const item = selected.find((row) => row.band === level)
                return <article key={level} className="space-y-1.5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-sm font-semibold"><PortalIcon name="file-text" /><span className="capitalize">{level} example</span></h4>{editing && <button type="button" onClick={() => { setBand(level); setSearch("") }} disabled={!evidence.some((row) => row.band === level && row.eligible)} className="rounded border border-slate-300 px-2 py-1 text-xs disabled:opacity-50" aria-label={`${item ? "Change" : "Choose"} ${level} example`}>{item ? "Change mock example" : "Choose mock example"}</button>}</div>

                    {/* !!! Upload remains disabled until validated file storage is connected. [SD] */}
                    {editing && <button type="button" disabled className="cursor-not-allowed rounded border border-slate-300 px-2 py-1 text-xs text-slate-500" aria-label={`Upload ${level} graded sample pending`}>Upload graded sample — pending</button>}
                    {item ? <>
                        <p className="text-sm">{studentName(item.student_id)} · <strong>{score(item)}</strong></p>
                        <p className="break-all text-xs text-slate-600">{item.filename}</p>
                        <p className="text-xs text-slate-600">Feedback: {item.instructor_feedback || "No feedback provided."}</p>
                        <button type="button" onClick={() => setWork(item)} className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs" aria-label={`Preview PDF for ${level} example`}><PortalIcon name="file-text" />Preview PDF</button>
                    </> : <p className="text-xs text-slate-600">No example selected.{!editing && " Use Edit report details to choose one."}</p>}
                </article>
            })}

            {/* Sponsor PRD Epic 4 requires an upload interface for graded samples/comments.
                !!! TODO (integration): Add validated approved attachment uploads and saved file versions.
                The mock Canvas picker above is a proposed convenience, not a substitute. [SD] */}
            {editing && <p className="border-t border-slate-200 py-2 text-[11px] text-slate-600">Upload the original graded work and any grading comments not already included in the file. Upload storage is not connected yet.</p>}
            <p className="py-2 text-[11px] text-slate-600">PDF previews use fictional work for the demo. Actual Canvas attachments and uploads remain pending.</p>
        </div>

        {/* Share one dialog between the mock PDF preview and replacement picker. */}
        <dialog ref={dialog} aria-labelledby="evidence-dialog-title" onCancel={close} className={`m-auto max-h-[90dvh] ${work ? "w-[min(64rem,96vw)]" : "w-[min(48rem,92vw)]"} overflow-hidden rounded-xl border border-slate-300 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/40`}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4"><h3 id="evidence-dialog-title" className="font-semibold">{work ? "Mock student work PDF" : `Choose ${band} example`}</h3><button type="button" onClick={close} className="rounded border border-slate-300 bg-white px-3 py-1 text-sm">Close</button></div>
            {work ? <div className="max-h-[78dvh] space-y-3 overflow-y-auto p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{studentName(work.student_id)} · {score(work)}</p>
                    {band && <div className="flex flex-wrap gap-2"><button type="button" autoFocus onClick={() => setWork(null)} className="rounded border border-slate-300 px-3 py-1 text-sm">Back to examples</button><button type="button" onClick={() => choose(work)} className="rounded bg-blue-800 px-3 py-1 text-sm text-white">Select this example</button></div>}
                </div>
                <p className="rounded bg-blue-50 p-2 text-xs">Fictional work for UI testing, generated as a PDF preview.</p>

                {/* !!! This preview generates fictional work, not an original Canvas attachment. [SD] */}
                <MockEvidencePdfPreview key={work.id} evidenceId={work.id} studentName={studentName(work.student_id)} />
                <details className="text-sm"><summary className="cursor-pointer text-blue-800">Read work as text</summary><p className="break-all py-2 text-xs text-slate-600">Mock source: {work.filename}</p><pre className="whitespace-pre-wrap break-words rounded border border-slate-200 bg-slate-50 p-3 font-mono text-sm">{work.content}</pre><p className="pt-2">Feedback: {work.instructor_feedback || "No feedback provided."}</p></details>
            </div> : <div className="space-y-3 p-4">
                <p className="text-sm">This is a proposed mock submission picker. Choose one graded work example for this category. Suggested ordering is for UI testing, not a sponsor-approved automatic-selection rule.</p>
                <label className="grid gap-1 text-sm">Search students or rubric scores<input type="search" autoFocus value={search} onChange={(event) => setSearch(event.target.value)} className="rounded border border-slate-300 p-2" /></label>
                <div role="region" aria-label="Eligible evidence submissions" tabIndex={0} className="max-h-[40dvh] overflow-y-auto"><ul className="divide-y divide-slate-200">{visible.map((item) => {
                    return <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-sm font-semibold">{studentName(item.student_id)} · {score(item)}</p><p className="text-xs">{item.suggested ? "Suggested · " : ""}{item.filename}</p></div><div className="flex gap-2"><button type="button" onClick={() => setWork(item)} className="rounded border border-slate-300 px-3 py-1 text-sm" aria-label={`Preview PDF for ${studentName(item.student_id)} as ${band} example`}>Preview PDF</button><button type="button" onClick={() => choose(item)} className="rounded border border-slate-300 px-3 py-1 text-sm disabled:opacity-50" aria-label={`Choose ${studentName(item.student_id)} as ${band} example`}>Select</button></div></li>
                })}</ul>{!visible.length && <p className="p-3 text-sm">No eligible submissions match your search.</p>}</div>
            </div>}
        </dialog>
    </>
}
