/**
 * File: CoordinatorDocumentsPage.tsx
 * Purpose: Shows planned supporting-document categories.
 * !!! File storage, uploads and document release are not connected yet. [SD]
 *
 * Search filters planned categories. Choosing a category shows its details;
 * file actions stay disabled until connected.
 */
import { useState } from "react"
import { PendingAction } from "./PendingAction"
import { PortalIcon } from "./PortalIcon"

// These are planned categories, not uploaded files.
const categories = [
    { title: "Course syllabi & curriculum maps", detail: "Course content and curriculum coverage for program review." },
    { title: "Student outcomes & PI mappings", detail: "Links between courses, assessments, outcomes and performance indicators." },
    { title: "Assessment plans", detail: "Assessment methods, schedules and evaluation processes." },
    { title: "Meeting records & decisions", detail: "Assessment discussions and improvement decisions." },
    { title: "Additional review materials", detail: "Other documents explicitly released for evaluator review." },
]
export function CoordinatorDocumentsPage() {
    const [search, setSearch] = useState("")
    const [selection, setSelection] = useState(categories[0].title)
    const visible = categories.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(search.trim().toLowerCase()))
    const selected = visible.find((item) => item.title === selection) ?? visible[0]
    return <div className="coordinator-schedules coordinator-documents">
        <p className="coordinator-page-notice">No supporting files are connected yet. These categories show planned options. Self-Study Report management is outside the current scope.</p>
        <label className="coordinator-work-search"><PortalIcon name="search" /><span className="sr-only">Search document categories</span><input type="search" placeholder="Search document categories" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div className="coordinator-schedules-layout">
            <section className="coordinator-schedules-list"><header><h3><PortalIcon name="archive" />Document categories</h3><span>{visible.length} categories</span></header><div className="coordinator-document-categories" role="region" aria-label="Document categories" tabIndex={0}>{visible.map((item) => <button type="button" key={item.title} aria-pressed={selected?.title === item.title} onClick={() => setSelection(item.title)}><PortalIcon name="file-text" /><span><strong>{item.title}</strong><span>{item.detail}</span><small>Files not connected</small></span></button>)}{!visible.length && <p role="status" className="p-4">No categories match your search.</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label="Document category details"><header><h3><PortalIcon name="file-text" />Category details</h3></header><div>{selected ? <><h4>{selected.title}</h4><p>{selected.detail}</p><dl><div><dt>Files</dt><dd>Not connected</dd></div><div><dt>Versions and release status</dt><dd>Not connected</dd></div></dl><p>When connected, each file will need its program, semester, title, version and release permissions.</p><div className="coordinator-task-actions"><PendingAction label="Upload document" /><PendingAction label="Edit document details" /><PendingAction label="Preview document" /><PendingAction label="Download document" /><PendingAction label="Release to evaluator" /><PendingAction label="Withdraw release" /></div></> : <p>Choose a document category.</p>}</div></section>
        </div>
    </div>
}
