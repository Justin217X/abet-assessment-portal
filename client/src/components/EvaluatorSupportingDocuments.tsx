/**
 * File: EvaluatorSupportingDocuments.tsx
 * Purpose: Shows searchable supporting-document categories for evaluator review.
 *
 * !!! Document uploads, storage, and released-file access are not connected yet. [SD]
 * !!! View, preview, and download buttons remain disabled until files are linked. [SD]
 *
 * !!! TODO: connect to saved documents, permissions, previews, and downloads.  [SD]
 */

import { PortalIcon } from "./PortalIcon"
import { useState } from "react"
import { PendingEvaluatorAction } from "./PendingEvaluatorAction"

// !!! These are planned document categories, not uploaded files or saved document records. [SD]
const categories = [
    { title: "Course syllabi & curriculum maps", detail: "Course content and curriculum coverage relevant to the program review." },
    { title: "Student outcomes & PI mappings", detail: "How courses and assessments connect to the program's outcomes and performance indicators." },
    { title: "Assessment plans", detail: "Assessment methods, schedules, and evaluation processes." },
    { title: "Meeting records & decisions", detail: "Supporting records of assessment discussions and improvement decisions." },
    { title: "Additional review materials", detail: "Other supporting documents explicitly released for the evaluator's review." },
]

export function EvaluatorSupportingDocuments() {

    // Track the text entered in the category search field.
    const [search, setSearch] = useState("")

    // Match category titles and descriptions without requiring the same capitalization.
    const visible = categories.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(search.toLowerCase()))
    const [selection, setSelection] = useState(categories[0].title)
    // Choosing a category changes the detail panel; no file access is implied.
    const selected = visible.find((item) => item.title === selection) ?? visible[0]
    return <div className="evaluator-records evaluator-documents">
        <p className="evaluator-notice">No supporting documents are connected yet. These categories are planned options, not released files. Self-Study Report management is outside the current scope.</p>
        <label className="evaluator-category-search">Search document categories<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Syllabus, outcome, plan or meeting" /></label>
        <div className="evaluator-columns">
            <section className="evaluator-panel evaluator-list"><header><h3><PortalIcon name="archive" />Document categories</h3><span>{visible.length} categories</span></header><div role="region" aria-label="Supporting document categories" tabIndex={0} className="evaluator-scroll evaluator-categories">{visible.map((item) => <button type="button" key={item.title} aria-pressed={selected?.title === item.title} onClick={() => setSelection(item.title)}><PortalIcon name="file-text" /><span><strong>{item.title}</strong><span>{item.detail}</span><small>Files not connected</small></span></button>)}{!visible.length && <p role="status" className="evaluator-empty">No categories match your search.</p>}</div></section>
            <section className="evaluator-panel evaluator-details" aria-label="Document category details"><header><h3><PortalIcon name="file-text" />Category details</h3></header><div className="evaluator-scroll">{selected ? <><h4>{selected.title}</h4><p>{selected.detail}</p><dl><div><dt>Released files</dt><dd>Not connected</dd></div><div><dt>Versions and file access</dt><dd>Pending</dd></div></dl><p>Only documents explicitly released for review will be available here.</p><div className="evaluator-actions"><PendingEvaluatorAction label="View documents" /><PendingEvaluatorAction label="Preview document" /><PendingEvaluatorAction label="Download document" /></div></> : <p className="evaluator-empty">Choose a document category.</p>}</div></section>
        </div>
    </div>
}
