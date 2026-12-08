/**
 * File: AdministratorDashboard.tsx
 * Purpose: Shows the Administrator menu and its selected page.
 *
 * !!! TODO:
 * - App.tsx: Allow access only after sign-in and an Administrator role check.
 * - App.tsx: Make onBackToSignIn end the real session before returning to sign-in.
 * - AdministratorRecordsPage.tsx: Replace fictional users, activity, settings, and errors
 *   with records returned by Django.
 * - Django: Check Administrator permissions before returning or changing records.
 * [SD]
 */

import { useState } from "react"
import { DashboardLayout } from "../components/DashboardLayout"
import { PortalIcon } from "../components/PortalIcon"
import { CoordinatorActivityPage } from "../components/CoordinatorActivityPage"
import { AdministratorRecordsPage } from "../components/AdministratorRecordsPage"
import "../styles/CoordinatorDashboard.css"
import "../styles/AdministratorDashboard.css"

type Props = { onBackToSignIn: () => void }

// Change this list to add, remove, or rename Administrator menu options.
const menu = [
    { id: "overview", label: "Dashboard", icon: "layout-dashboard" },
    { id: "activity", label: "Activity", icon: "clock" },
    { id: "users", label: "Users & access", icon: "users" },
    { id: "settings", label: "Application settings", icon: "clipboard-list" },
    { id: "errors", label: "Application errors", icon: "circle-exclamation-point" },
] as const

type Page = (typeof menu)[number]["id"]
export function AdministratorDashboard({ onBackToSignIn }: Props) {

    // Remember which menu page is open. Start with Dashboard.
    const [activePage, setActivePage] = useState<Page>("overview")
    const [selection, setSelection] = useState("")
    const [summary, setSummary] = useState("all")
    const openPage = (page: Page, id = "", filter = "all") => {
        setActivePage(page); setSelection(id); setSummary(filter)
    }

    // Create a button for each menu option.
    const navigation = <>
        {menu.map((item) => <button type="button" key={item.id} aria-label={item.label} aria-current={activePage === item.id ? "page" : undefined} onClick={() => openPage(item.id)}><PortalIcon name={item.icon} /><span className="administrator-nav-full">{item.label}</span><span className="administrator-nav-short" aria-hidden="true">{item.id === "overview" ? "Home" : item.id === "activity" ? "Activity" : item.id === "users" ? "Users" : item.id === "settings" ? "Settings" : "Errors"}</span></button>)}

    </>
    return <DashboardLayout className="administrator-portal" role="System Administrator" showWorkspaceHelp={false} showPreviewStatus={false} title={menu.find((item) => item.id === activePage)!.label} navigation={navigation} onSignOut={onBackToSignIn}>
        {/* Reuse Coordinator's Activity layout with Administrator events only. */}
        {activePage === "activity" ? <CoordinatorActivityPage role="admin" /> : <AdministratorRecordsPage key={`${activePage}-${selection}-${summary}`} view={activePage} initialSelectedId={selection} initialSummary={summary} onNavigate={openPage} />}
    </DashboardLayout>
}
