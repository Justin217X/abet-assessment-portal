/**
 * File: WorkspaceHelp.tsx
 * Purpose: Shares short Help guidance for Faculty, Coordinator and Evaluator.
 * The dialog supports keyboard use and returns focus to Help when closed.
 * !!! TODO: Add an approved support contact before enabling contact support. [SD]
 */
import { useId, useRef } from "react"
import { PortalIcon } from "./PortalIcon"
import "../styles/WorkspaceHelp.css"

type Role = "Faculty" | "Coordinator" | "ABET Evaluator"
const guidance: Record<Role, { heading: string; text: string }[]> = {
    Faculty: [
        { heading: "Find your assigned work", text: "Use My assessments to search assignments. Select Review report to open the chosen assessment. Summary cards filter matching work." },
        { heading: "Review the report and roster", text: "View roster shows student membership. Edit report details changes the explanation and evidence choices in the demo. Scores and rubric corrections belong in Canvas." },
        { heading: "Peer reviews and archived reports", text: "Peer reviews separates Assigned to me from Feedback on my reports. Report archive opens available PDFs in a full browser tab." },
    ],
    Coordinator: [
        { heading: "Plan and assign work", text: "Use Create schedule and Assign work from More or the Dashboard. Saved demo plans appear in the shared work lists." },
        { heading: "Track reporting progress", text: "Summary cards open matching records. Assessment progress and Peer reviews show task and review status. Calendar dates open matching deadlines." },
        { heading: "Review reports and supporting materials", text: "Report archive shows available PDFs and report details. Supporting documents and release controls are still pending. Coverage gaps identifies tasks without saved report records; it does not measure full accreditation coverage." },
    ],
    "ABET Evaluator": [
        { heading: "Find released reports", text: "Use campus, subject, semester and search filters to find released examples. Source labels separate supplied historical PDFs from AI mock records." },
        { heading: "Review details and PDFs", text: "View details shows report information. Open PDF opens an available file in a full browser tab. Mock report PDFs and linked evidence may still be pending." },
        { heading: "Review other materials", text: "Improvement actions links to released report records. Supporting documents currently shows planned categories. This workspace is read-only." },
    ],
}
export function WorkspaceHelp({ role }: { role: Role }) {
    const dialog = useRef<HTMLDialogElement>(null)
    const trigger = useRef<HTMLButtonElement>(null)
    const titleId = useId()
    return <>
        <button ref={trigger} type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><PortalIcon name="circle-question-mark" />Help</button>
        <dialog ref={dialog} className="workspace-help-dialog" aria-labelledby={titleId} onClose={() => trigger.current?.focus()}>
            <header><h2 id={titleId}><PortalIcon name="circle-question-mark" />{role === "ABET Evaluator" ? "Evaluator" : role} Help</h2><button type="button" className="workspace-help-close" onClick={() => dialog.current?.close()}>Close help</button></header>
            <div className="workspace-help-body">
                {guidance[role].map((item) => <section key={item.heading}><h3>{item.heading}</h3><p>{item.text}</p></section>)}
                <section><h3>If something does not work</h3><p>Check active filters if a list looks empty. Disabled buttons are unfinished features. If records fail to load, refresh once. If the problem continues, note the page and error message for support.</p></section>
                <section className="workspace-help-support"><h3>Contact support</h3><p>A support contact has not been configured yet. Use the agreed project or course communication channel for now.</p><p>Do not include passwords, access tokens or student records in a support message.</p></section>
            </div>
            <footer>Demo records are fictional. Live university connections and production permissions are pending.</footer>
        </dialog>
    </>
}
