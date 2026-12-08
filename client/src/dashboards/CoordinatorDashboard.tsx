/**
 * File: CoordinatorDashboard.tsx
 * Purpose: Shows the Coordinator menu and its selected page.
 *
 * !!! TODO:
 * - App.tsx and Django: Check the signed-in user's Coordinator access.
 * - App.tsx: Make Sign out end the real portal session.
 * - CoordinatorPlanningPage.tsx: Connect schedules and work assignments
 *   to production APIs with permission checks.
 * - Coordinator page components: Connect real records and the pending actions.
 * - App.tsx and Django: Check Faculty access before opening Faculty workspace.
 * - Remove the PDF samples menu option from production navigation.
 *   Keep historical examples separately for demonstrations.
 * [SD]
 */

import { useRef, useState } from "react"
import { DashboardLayout } from "../components/DashboardLayout"
import { PortalIcon } from "../components/PortalIcon"
import { CoordinatorPlanningPage } from "../components/CoordinatorPlanningPage"
type DashboardRecordFilter = { semesterId?: string; statuses?: string[]; excludeCompleted?: boolean }
import { SampleReportLibrary } from "../components/SampleReportLibrary"
import { CoordinatorDocumentsPage } from "../components/CoordinatorDocumentsPage"
import { CoordinatorActivityPage } from "../components/CoordinatorActivityPage"
import { CoordinatorImprovementPage } from "../components/CoordinatorImprovementPage"
import { CoordinatorArchivePage } from "../components/CoordinatorArchivePage"
import { CoordinatorOutcomesPage } from "../components/CoordinatorOutcomesPage"
import { CoordinatorPeerReviewsPage } from "../components/CoordinatorPeerReviewsPage"
import { CoordinatorAssessmentProgressPage } from "../components/CoordinatorAssessmentProgressPage"
import { CoordinatorSchedulesPage } from "../components/CoordinatorSchedulesPage"
import { CoordinatorOverview } from "../components/CoordinatorOverview"
import "../styles/CoordinatorDashboard.css"

type Props = { onBackToSignIn: () => void; onOpenFacultyWorkspace: () => void }
const menu = [
    { id: "activity", label: "Activity", icon: "clock" },
    { id: "overview", label: "Dashboard", icon: "layout-dashboard" },
    { id: "schedules", label: "Schedules & tasks", icon: "calendar-days" },
    { id: "progress", label: "Assessment progress", icon: "chart-no-axes-column" },
    { id: "reviews", label: "Peer reviews", icon: "users" },
    { id: "outcomes", label: "Outcomes & PIs", icon: "clipboard-list" },
    { id: "archive", label: "Report archive", icon: "archive" },
    { id: "improvement", label: "Improvement actions", icon: "clipboard-list" },
    { id: "documents", label: "Supporting documents", icon: "file-text" },
    { id: "sample-reports", label: "PDF samples", icon: "file-text" },
    { id: "coverage", label: "Coverage gaps", icon: "circle-exclamation-point" },
    { id: "scheduleEditor", label: "Create schedule", icon: "calendar-days" },
    { id: "assignTask", label: "Assign work", icon: "clipboard-list" },
] as const

// Allow only page IDs listed in the menu.
type Page = (typeof menu)[number]["id"]
export function CoordinatorDashboard({ onBackToSignIn, onOpenFacultyWorkspace }: Props) {

    // The internal overview ID stays the same; the visible page is Dashboard.
    const [activePage, setActivePage] = useState<Page>("overview")
    const [recordSelection, setRecordSelection] = useState("")
    const [recordFilter, setRecordFilter] = useState<DashboardRecordFilter>({})

    // Keep every page reachable without a scrolling navigation bar.
    const moreMenu = useRef<HTMLDetailsElement>(null)
    const shortLabels = { overview: "Home", schedules: "Tasks", progress: "Status", reviews: "Review", outcomes: "PIs", archive: "Files", improvement: "Actions" }
    const primaryIds = ["overview", "schedules", "progress", "reviews", "outcomes", "archive", "improvement"]
    const secondary = menu.filter((item) => !primaryIds.includes(item.id))
    const openPage = (page: Page, selectedId = "", filter: DashboardRecordFilter = {}) => {
        setActivePage(page)
        setRecordSelection(selectedId)
        setRecordFilter(filter)
        if (moreMenu.current) moreMenu.current.open = false
    }
    const navigation = <>
        {primaryIds.map((id) => menu.find((item) => item.id === id)!).map((item) => <button type="button" key={item.id} aria-label={item.label} aria-current={activePage === item.id ? "page" : undefined} onClick={() => openPage(item.id)}><PortalIcon name={item.icon} /><span className="coordinator-nav-full">{item.label}</span><span className="coordinator-nav-short" aria-hidden="true">{shortLabels[item.id as keyof typeof shortLabels]}</span></button>)}
        <details ref={moreMenu} className="coordinator-more" onKeyDown={(event) => { if (event.key === "Escape" && moreMenu.current) { moreMenu.current.open = false; moreMenu.current.querySelector("summary")?.focus() } }}>
            <summary aria-current={secondary.some((item) => item.id === activePage) ? "page" : undefined}>More<PortalIcon name="chevron-down" /></summary>
            <div className="coordinator-more-menu">{secondary.map((item) => <button type="button" key={item.id} aria-current={activePage === item.id ? "page" : undefined} onClick={() => openPage(item.id)}><PortalIcon name={item.icon} />{item.label}</button>)}</div>
        </details>
    </>
    return <DashboardLayout className={`coordinator-portal ${activePage === "overview" ? "coordinator-overview-view" : ""}`} role="Coordinator" showPreviewStatus={false} showWorkspaceHelp={false} headerActions={<button type="button" className="coordinator-workspace-switch" onClick={onOpenFacultyWorkspace}><PortalIcon name="graduation-cap" />Faculty workspace</button>} title={menu.find((item) => item.id === activePage)!.label} navigation={navigation} onSignOut={onBackToSignIn}>

        {/* Each page keeps its own filters and selected record. */}
        {activePage === "overview" ? <CoordinatorOverview onCreateSchedule={() => openPage("scheduleEditor")} onAssignWork={() => openPage("assignTask")} onOpenProgress={(id) => openPage("progress", id)} onOpenReviews={(id) => openPage("reviews", id)} onOpenSchedules={() => openPage("schedules")} onOpenCoverage={(semesterId) => openPage("coverage", "", { semesterId })} onOpenImprovements={(semesterId) => openPage("improvement", "", { semesterId })} onOpenDocuments={() => openPage("documents")} onOpenSummary={(kind, semesterId) => openPage(kind === "reviews" ? "reviews" : "progress", "", { semesterId, statuses: kind === "ready" ? ["ready_for_review"] : kind === "complete" ? ["submitted", "archived"] : undefined, excludeCompleted: kind === "reviews" })} /> : activePage === "activity" ? <CoordinatorActivityPage onOpenRecord={(kind, id) => openPage(kind === "assessment" ? "progress" : kind === "report" ? "archive" : kind === "review" ? "reviews" : "schedules", id)} /> : activePage === "improvement" ? <CoordinatorImprovementPage key={recordFilter.semesterId ?? "all"} initialSemesterId={recordFilter.semesterId} onOpenReport={(id) => openPage("archive", id)} onOpenAssessment={(id) => openPage("progress", id)} /> : activePage === "archive" ? <CoordinatorArchivePage key={`${recordSelection}-${recordFilter.semesterId ?? ""}`} initialSelectedId={recordSelection} initialSemesterId={recordFilter.semesterId} onOpenAssessment={(id) => openPage("progress", id)} /> : activePage === "outcomes" ? <CoordinatorOutcomesPage onOpenAssessment={(id) => openPage("progress", id)} /> : activePage === "reviews" ? <CoordinatorPeerReviewsPage key={`${recordSelection}-${JSON.stringify(recordFilter)}`} initialSelectedId={recordSelection} initialSemesterId={recordFilter.semesterId} initialPendingOnly={recordFilter.excludeCompleted} onOpenArchive={(reportId) => openPage("archive", reportId)} /> : activePage === "progress" ? <CoordinatorAssessmentProgressPage key={`${recordSelection}-${JSON.stringify(recordFilter)}`} initialSelectedId={recordSelection} initialSemesterId={recordFilter.semesterId} initialStatuses={recordFilter.statuses} onCreateSchedule={() => openPage("scheduleEditor")} onAssignWork={() => openPage("assignTask")} /> : activePage === "schedules" ? <CoordinatorSchedulesPage key={`${recordSelection}-${recordFilter.semesterId ?? ""}`} initialSelectedId={recordSelection} initialSemesterId={recordFilter.semesterId} onCreateSchedule={() => openPage("scheduleEditor")} onAssignWork={() => openPage("assignTask")} /> : activePage === "scheduleEditor" || activePage === "assignTask" ? <CoordinatorPlanningPage key={activePage} kind={activePage === "scheduleEditor" ? "schedule" : "assignment"} /> : activePage === "documents" ? <CoordinatorDocumentsPage /> : activePage === "sample-reports" ? <SampleReportLibrary fullPage /> : <CoordinatorSchedulesPage key={`coverage-${recordFilter.semesterId ?? ""}`} view="coverage" initialSemesterId={recordFilter.semesterId} onCreateSchedule={() => openPage("scheduleEditor")} onAssignWork={() => openPage("assignTask")} />}
    </DashboardLayout>
}
