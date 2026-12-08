/**
 * File: FacultyArchivePage.tsx
 * Purpose: Shows one searchable archive list and opens available PDFs in a full browser tab.
 * Supplied historical files and fictional records keep their own source labels.
 *
 * !!! TODO: Replace demo loading and fixed faculty identity with authorized saved reports. [SD]
 * !!! Mock records have no connected PDF files yet. Do not substitute unrelated sample PDFs. [SD]
 *
 * Open and Download stay in the single archive list.
 * PDFs open in a full browser tab.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../../../api/portalData"
import type { PortalData } from "../../../api/portalData"
import { CourseFilters } from "../../../components/CourseFilters"
import { PortalIcon } from "../../../components/PortalIcon"

type Entry = { id: string; title: string; course: string; semester: string; pi: string; campus: string; filename: string; status: string; source: string; available: boolean; preview: string; download: string; detail: string }
export function FacultyArchivePage() {
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [search, setSearch] = useState("")
    const [campus, setCampus] = useState("")
    const [subject, setSubject] = useState("")
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load the archive.")
        })
        return () => controller.abort()
    }, [])
    if (error) return <p role="alert">{error}</p>
    if (!data) return <p role="status">Loading archive records...</p>
    const entries: Entry[] = data.sample_reports.map((row) => ({
        id: `sample-${row.id}`, title: row.title, course: row.course_code, semester: row.semester, pi: row.pi_code,
        campus: row.campus_id ?? "not-specified", filename: row.filename, status: "Historical example", source: "Supplied PDF",
        available: row.file_available, preview: row.preview_url, download: row.download_url,
        detail: `${row.page_count} pages / ${(row.size_bytes / 1024 / 1024).toFixed(1)} MB`,
    }))
    for (const report of data.reports) {
        const assessment = data.assessments.find((row) => row.id === report.assessment_id && row.faculty_id === "faculty-1")
        if (!assessment) continue
        const course = data.courses.find((row) => row.id === assessment.course_id)
        const version = data.assignment_versions.find((row) => row.id === report.assignment_version_id)
        entries.push({ id: `report-${report.id}`, title: assessment.task_title ?? version?.payload.name ?? "Saved report", course: course?.course_code ?? "Unknown course",
            semester: data.semesters.find((row) => row.id === assessment.semester_id)?.label ?? "Not specified",
            pi: data.indicators.find((row) => row.id === assessment.indicator_id)?.code ?? "Not specified", campus: course?.campus_id ?? "not-specified",
            filename: report.filename, status: report.status.replaceAll("_", " "), source: "AI-generated mock record",
            available: false, preview: "", download: "", detail: `Version ${report.report_version} / Saved ${report.generated_at.slice(0, 10)}` })
    }
    const visible = entries.filter((row) => (!campus || row.campus === campus) && (!subject || row.course.split(" ")[0] === subject)
        && `${row.title} ${row.course} ${row.semester} ${row.pi} ${row.filename} ${row.status} ${row.source}`.toLowerCase().includes(search.trim().toLowerCase()))
    const campusIds = new Set(entries.map((row) => row.campus))
    const campuses = (data.campuses ?? []).filter((row) => campusIds.has(row.id)).map((row) => ({ id: row.id, name: row.name }))
    if (campusIds.has("not-specified")) campuses.push({ id: "not-specified", name: "Not specified" })
    return <div className="faculty-archive-browser">
        <p className="faculty-archive-notice">Supplied historical PDFs and AI-generated mock records appear in one list. Each entry identifies its source. Historical PDF campuses are unverified; mock report PDF generation is pending.</p>
        <CourseFilters campuses={campuses} campus={campus} subject={subject} onCampusChange={setCampus} onSubjectChange={setSubject} onClear={() => { setCampus(""); setSubject(""); setSearch("") }} />
        <section className="faculty-archive-panel" aria-label="Report archive list">
            <header className="faculty-archive-heading"><h3><PortalIcon name="archive" />Archived reports</h3><span>{visible.length} of {entries.length} entries</span></header>
            <div className="faculty-archive-tools"><label className="faculty-list-search"><PortalIcon name="search" /><span className="sr-only">Search report archive</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Course, assignment, semester, PI or filename" /></label><span>PDFs open in a full browser tab.</span></div>
            <div className="faculty-archive-scroll" role="region" aria-label="Archive records" tabIndex={0}>
                <ul>{visible.map((row) => <li key={row.id} className="faculty-archive-entry">
                    <span className="faculty-archive-file-icon"><PortalIcon name="file-text" /></span>
                    <div className="faculty-archive-entry-info"><div><h4>{row.course} / PI {row.pi}</h4><span className={`faculty-archive-status ${row.source === "Supplied PDF" ? "faculty-archive-supplied" : "faculty-archive-mock"}`}>{row.source}</span><span className="faculty-archive-status">{row.status}</span></div>
                        <p className="faculty-archive-title">{row.title}</p><p>{row.semester} / {row.detail}</p><p className="faculty-archive-filename">{row.filename}</p>
                    </div>
                    <div className="faculty-archive-entry-actions">{row.available ? <><a href={`${row.preview}#view=FitH`} target="_blank" rel="noopener noreferrer" aria-label={`Open PDF: ${row.filename}`}><PortalIcon name="file-text" />Open PDF</a><a href={row.download} className="faculty-archive-download" aria-label={`Download PDF: ${row.filename}`}><PortalIcon name="download" />Download</a></> : <button type="button" disabled>{row.source === "Supplied PDF" ? "PDF unavailable locally" : "PDF not generated - pending"}</button>}</div>
                </li>)}</ul>
                {!visible.length && <p role="status" className="faculty-panel-empty">No archive entries match your search or filters.</p>}
            </div>
        </section>
    </div>
}
