/**
 * File: SampleReportLibrary.tsx
 * Purpose: Lets users search, preview, and download supplied historical PDFs.
 *
 * !!! Historical examples are not newly generated reports for the fictional assessments. [SD]
 *
 * !!! TODO: Keep as demo library or reuse its viewer for real archives. [SD]
 *
 * Coordinator uses fullPage to show one list with full-tab PDF links.
 * Other callers keep the existing embedded preview.
 */

import { PortalIcon } from "./PortalIcon"
import { CourseFilters } from "./CourseFilters"
import { useEffect, useState } from "react"
import type { PortalData } from "../api/portalData"

type Props = { campuses?: PortalData["campuses"]; data?: PortalData; reports?: PortalData["sample_reports"]; evaluator?: boolean; fullPage?: boolean }
export function SampleReportLibrary({ data: supplied, reports, campuses: suppliedCampuses, evaluator = false, fullPage = false }: Props) {
    const [loadedReports, setLoadedReports] = useState<PortalData["sample_reports"] | null>(null)
    const [error, setError] = useState("")

    // Keep search text separate from the PDF currently being viewed.
    const [search, setSearch] = useState("")
    const [campusFilter, setCampusFilter] = useState("")
    const [subjectFilter, setSubjectFilter] = useState("")
    const [selection, setSelection] = useState("")
    useEffect(() => {
        if (supplied || reports) return
        const controller = new AbortController()
        // Keep catalog loading separate from dashboard data and database records.
        fetch("/api/demo/sample-reports/", { signal: controller.signal }).then(async (response) => {
            if (!response.ok) throw new Error("Could not load historical samples. Check Django.")
            const body = await response.json()
            if (!Array.isArray(body.sample_reports)) throw new Error("The sample catalog returned an invalid response.")
            setLoadedReports(body.sample_reports)
        }).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load example PDFs.") })
        return () => controller.abort()
    }, [supplied, reports])
    const data = supplied
    if (error) return <p role="alert">{error}</p>
    if (!data && !reports && !loadedReports) return <p role="status">Loading provided PDF examples…</p>
    const rows = reports ?? data?.sample_reports ?? loadedReports ?? []
    const campusIds = new Set(rows.map((row) => row.campus_id ?? "not-specified"))
    const campuses = [...(suppliedCampuses ?? data?.campuses ?? [])]
    if (campusIds.has("not-specified")) campuses.push({ id: "not-specified", name: "Not specified" })
    const visible = rows.filter((row) =>
        (!campusFilter || (row.campus_id ?? "not-specified") === campusFilter) &&
        (!subjectFilter || row.course_code.split(" ")[0] === subjectFilter) &&
        [row.course_code, row.pi_code, row.filename].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
    const selected = visible.find((row) => row.id === selection && row.file_available) ?? visible.find((row) => row.file_available)
    return <div className={fullPage ? "coordinator-pdf-samples" : "space-y-3"}>
        <p className="rounded-lg bg-blue-50 p-3 text-sm">Provided historical PDF examples · Fall2025 · Original supplied files, not generative AI reports. {evaluator ? "Read-only historical examples released to the Evaluator demo profile. Live authentication and production permissions remain pending." : "These illustrate the final format; they do not represent the selected fictional assessment."}</p>
        <CourseFilters campuses={campuses} campus={campusFilter} subject={subjectFilter} onCampusChange={setCampusFilter} onSubjectChange={setSubjectFilter} onClear={() => { setCampusFilter(""); setSubjectFilter(""); setSearch("") }} />
        <p className="text-xs text-slate-600">Historical sample campuses are not verified and appear as Not specified.</p>
        <div className="flex flex-wrap items-end justify-between gap-3"><label className="grid w-full max-w-lg gap-1 text-sm font-medium">Search PDF samples<input type="search" placeholder="Course, PI or filename" value={search} onChange={(event) => setSearch(event.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2" /></label><p role="status" className="text-sm">{visible.length} of {rows.length} supplied PDFs</p></div>
        {fullPage ? <section className="coordinator-pdf-list"><h3 className="coordinator-planning-heading"><PortalIcon name="file-text" />Supplied PDF samples <span>{visible.length} files</span></h3><div role="region" aria-label="Provided PDF samples" tabIndex={0}><ul>{visible.map((row) => <li key={row.id}><div><h4>{row.course_code} / PI {row.pi_code}</h4><p>{row.semester} / {row.page_count} pages / {(row.size_bytes / 1024 / 1024).toFixed(1)} MB</p><p className="break-all">{row.filename}</p></div><div className="coordinator-pdf-actions">{row.file_available ? <><a href={row.preview_url} target="_blank" rel="noreferrer">Open PDF in full tab</a><a href={row.download_url}>Download PDF</a></> : <span>File not available locally</span>}</div></li>)}</ul>{!visible.length && <p role="status" className="p-4">No PDF samples match your search or filters.</p>}</div></section> : <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[19rem_minmax(0,1fr)]">
            <div role="region" aria-label="Provided PDF samples" tabIndex={0} className="max-h-[62dvh] overflow-y-auto pr-2 [scrollbar-gutter:stable]"><ul className="space-y-2">{visible.map((row) => <li key={row.id} className={`rounded-lg border p-3 ${selected?.id === row.id ? "border-blue-700 bg-blue-50" : "border-slate-200 bg-white"}`}><h3 className="text-sm font-semibold">{row.course_code} · PI {row.pi_code}</h3><p className="text-xs">{row.semester} · {row.page_count} pages · {(row.size_bytes / 1024 / 1024).toFixed(1)} MB</p><p className="mt-1 break-all text-xs text-slate-600">{row.filename}</p><button type="button" disabled={!row.file_available} aria-pressed={selected?.id === row.id} onClick={() => setSelection(row.id)} className="mt-2 rounded border border-slate-300 bg-white px-3 py-1 text-sm disabled:opacity-50">{row.file_available ? "Preview PDF" : "File not available locally"}</button></li>)}</ul>{!visible.length && <p className="p-3 text-sm">No PDF samples match your search or filters.</p>}</div>
            <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white" aria-label="Historical PDF preview">
                {selected?.file_available ? <><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 p-3"><h3 className="text-sm font-semibold">{selected.course_code} · PI {selected.pi_code}</h3><div className="flex gap-3 text-sm"><a href={selected.preview_url} target="_blank" rel="noreferrer" className="underline">Open PDF</a><a href={selected.download_url} className="underline">Download sample</a></div></div><iframe key={selected.id} title={`Historical PDF ${selected.filename}`} src={selected.preview_url} className="h-[62dvh] w-full border-0" /><p className="p-2 text-xs text-slate-600">If the embedded viewer is unavailable, use Open PDF. Original file content is preserved.</p></> : <p className="p-4 text-sm">No available PDF matches the current filters. Clear filters or choose another record; local files may also need to be configured.</p>}
            </section>
        </div>}
    </div>
}
