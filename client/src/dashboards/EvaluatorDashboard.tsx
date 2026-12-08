/**
 * File: EvaluatorDashboard.tsx
 * Purpose: Shows the Evaluator menu and its selected read-only page.
 *
 * !!! TODO:
 * - App.tsx and Django: Check the signed-in user's Evaluator access.
 * - App.tsx: Make Sign out end the real portal session.
 * - EvaluatorReportArchive.tsx: Show actual released reports and evidence.
 * - EvaluatorSupportingDocuments.tsx: Load released supporting documents.
 * - EvaluatorRecordsPage.tsx: Load authorized improvement actions and follow-up results.
 * - Replace pending controls in EvaluatorRecordsPage.tsx with working
 *   preview, download, and follow-up evidence actions.
 * - Update the preview messages below when these connections work.
 * [SD]
 *
 * !!! Django must check file permissions. Hiding menu options is not enough. [SD]
 */

import { useState } from "react"
import { DashboardLayout } from "../components/DashboardLayout"
import { PortalIcon } from "../components/PortalIcon"
import { EvaluatorReportArchive } from "../components/EvaluatorReportArchive"
import { EvaluatorSupportingDocuments } from "../components/EvaluatorSupportingDocuments"
import { EvaluatorRecordsPage } from "../components/EvaluatorRecordsPage"
import "../styles/EvaluatorDashboard.css"

type Props = { onBackToSignIn: () => void }

// Add, remove, or rename Evaluator menu options here.
const menu = [
    { id: "reports", label: "Assessment reports & evidence", icon: "file-text" },
    { id: "documents", label: "Supporting documents", icon: "archive" },
    { id: "improvement", label: "Improvement actions", icon: "clipboard-list" },
] as const

// Allow only page IDs listed in the menu.
type Page = (typeof menu)[number]["id"]
export function EvaluatorDashboard({ onBackToSignIn }: Props) {

    // Remember the open page. Start with Assessment reports & evidence.
    const [activePage, setActivePage] = useState<Page>("reports")
    const [reportSelection, setReportSelection] = useState("")

    // Create a button for each menu option.
    const navigation = <>
        {menu.map((item) => <button type="button" key={item.id} aria-label={item.label} aria-current={activePage === item.id ? "page" : undefined} onClick={() => { setActivePage(item.id); setReportSelection("") }}><PortalIcon name={item.icon} /><span className="evaluator-nav-full">{item.label}</span><span className="evaluator-nav-short" aria-hidden="true">{item.id === "reports" ? "Reports" : item.id === "documents" ? "Documents" : "Actions"}</span></button>)}

    </>
    return <DashboardLayout className="evaluator-portal" role="ABET Evaluator" headerActions={<span className="evaluator-read-only">Read-only demo</span>} showPreviewStatus={false} showWorkspaceHelp={false} title={menu.find((item) => item.id === activePage)!.label} navigation={navigation} onSignOut={onBackToSignIn}>
        {/* Each page keeps its own filters. Linked actions open the exact released report. */}
        {activePage === "reports" ? <EvaluatorReportArchive key={reportSelection} initialSelectedId={reportSelection} /> : activePage === "documents" ? <EvaluatorSupportingDocuments /> : <EvaluatorRecordsPage view="improvement" onOpenReport={(id) => { setReportSelection(id); setActivePage("reports") }} />}
    </DashboardLayout>
}
