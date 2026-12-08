/**
 * File: FacultyDashboard.tsx
 * Purpose: Shows priority work and expandable Faculty record lists.
 *
 * Developer notes:
 * - Change menu options in facultyMenu below.
 * - Courses, reports, and activity start collapsed to keep priority work visible.
 * - Change Faculty layout styles in ../styles/FacultyDashboard.css.
 * - Change shared dashboard styles in ../styles/DashboardStyles.css.
 * - Change university names and images in ../config/branding.ts.
 *
 * !!! TODO:
 * - App.tsx and Django: Check Faculty access and make Sign out end the real session.
 * - api/portalData.ts and Django: Replace demo requests with live saved records.
 * - helpers/facultyDashboardData.ts: Replace the demo profile with the signed-in user.
 * - Replace the fall-2026 starting semester below with an available current semester.
 * - RecentActivity.tsx: Show activity saved by Django for the signed-in user.
 * - Connect recent-report downloads below to saved PDFs with server access checks.
 * - AssessmentWorkflowPage.tsx: Connect roster refresh, server drafts, final PDFs,
 *   submission, and archiving. Keep those changes in the reporting page.
 * - Update demo labels and error messages after live data is connected.
 * [SD]
 */

import { useEffect, useId, useState } from "react"
import type { CSSProperties } from "react"
import { WorkspaceHelp } from "../components/WorkspaceHelp"
import { PortalIcon } from "../components/PortalIcon"
import { FacultyDeadlineCalendar } from "../components/FacultyDeadlineCalendar"
import { CampusBanner } from "../components/CampusBanner"
import { MyAssessmentsPage } from "../pages/previews/faculty/MyAssessmentsPage"
import { FacultyPeerReviewsPage } from "../pages/previews/faculty/FacultyPeerReviewsPage"
import { FacultyArchivePage } from "../pages/previews/faculty/FacultyArchivePage"
import { AssessmentWorkflowPage } from "../pages/previews/faculty/AssessmentWorkflowPage"
import { ReportPreparationPage } from "../pages/previews/faculty/ReportPreparationPage"
import { branding } from "../config/branding"
import { buildFacultyDashboardData } from "../helpers/facultyDashboardData"
import { loadPortalData } from "../api/portalData"
import type { PortalData } from "../api/portalData"
import { activityChanged, readDemoActivity } from "../api/demoActivity"
import "../styles/DashboardStyles.css"
import "../styles/FacultyDashboard.css"

type FacultyDashboardProps = { onBackToSignIn: () => void }

const facultyMenu = [
    { id: "dashboard", icon: "layout-dashboard", label: "Dashboard" },
    { id: "assessments", icon: "clipboard-list", label: "My assessments" },
    { id: "roster", icon: "users", label: "View roster" },
    { id: "report", icon: "file-text", label: "Final Instrument Report" },
    { id: "reviews", icon: "users", label: "Peer reviews" },
    { id: "archive", icon: "archive", label: "Report archive" },
] as const

type FacultyPage = (typeof facultyMenu)[number]["id"]
type ExpandableSection = "courses" | "reports" | "activity"

export function FacultyDashboard({ onBackToSignIn }: FacultyDashboardProps) {
    const [activePage, setActivePage] = useState<FacultyPage>("dashboard")
    const [data, setData] = useState<PortalData | null>(null)
    const [loadError, setLoadError] = useState("")
    const [semesterId, setSemesterId] = useState("fall-2026")
    const [assessmentLinkFilter, setAssessmentLinkFilter] = useState<{ semesterId: string; statuses: string[] } | null>(null)
    const [reviewLinkSemester, setReviewLinkSemester] = useState("")
    const [selectedAssessmentId, setSelectedAssessmentId] = useState("")
    const [expandedSection, setExpandedSection] = useState<ExpandableSection | null>(null)
    const sectionId = useId()
    const [courseSearch, setCourseSearch] = useState("")
    const [reportSearch, setReportSearch] = useState("")
    const [activitySearch, setActivitySearch] = useState("")
    const [localActivity, setLocalActivity] = useState(readDemoActivity)

    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason.message : "Could not load fictional records.")
        })
        return () => controller.abort()
    }, [])

    // Keep the collapsed activity count in step with browser demo updates.
    useEffect(() => {
        const update = () => setLocalActivity(readDemoActivity())
        window.addEventListener(activityChanged, update)
        window.addEventListener("storage", update)
        return () => { window.removeEventListener(activityChanged, update); window.removeEventListener("storage", update) }
    }, [])

    const { sampleCourses, sampleTasks, sampleAssessments, sampleReports, samplePeerReviews, sampleFaculty } = buildFacultyDashboardData(data, semesterId)
    const matches = (text: string, query: string) => text.toLowerCase().includes(query.trim().toLowerCase())
    const courses = sampleCourses.filter((row) => matches(`${row.code} ${row.title}`, courseSearch))
    const reports = [...sampleReports].filter((row) => matches(`${row.title} ${row.course} ${row.archived}`, reportSearch))
        .sort((a, b) => b.date.localeCompare(a.date))
    const complete = sampleAssessments.filter((row) => row.complete).length
    const total = sampleAssessments.length
    const percentage = total ? Math.round(complete / total * 100) : 0
    const assignedReviews = samplePeerReviews.filter((row) => row.status !== "completed")
    const activityEvents = [...(data?.activity ?? []), ...localActivity].filter((row) => row.roles.includes("faculty"))
        .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    const activities = activityEvents.filter((row) => matches(`${row.title} ${row.description} ${row.actor}`, activitySearch))
    const pageTitle = facultyMenu.find(({ id }) => id === activePage)?.label
    const openAssessmentList = (statuses: string[] = []) => { setAssessmentLinkFilter({ semesterId, statuses }); setActivePage("assessments") }
    const openReviewList = () => { setReviewLinkSemester(semesterId); setActivePage("reviews") }
    const openRoster = (id: string) => { setSelectedAssessmentId(id); setActivePage("roster") }
    const openReport = (id: string) => { setSelectedAssessmentId(id); setActivePage("report") }

    return (
        <div className={`faculty-portal faculty-responsive ${activePage === "dashboard" ? "faculty-dashboard-view" : ""}`}
            style={{ "--portal-pattern": `url("${branding.graphicPattern.imageUrl}")` } as CSSProperties}>
            <a className="faculty-skip-link" href="#faculty-content">Skip to content</a>
            <header className="faculty-header">
                <a href="#faculty-content" className="faculty-brand" onClick={() => setActivePage("dashboard")}>
                    <PortalIcon name="graduation-cap" className="faculty-brand-icon" />{branding.portalName}
                </a>
                <div className="faculty-header-actions">
                    <span>Faculty workspace</span>
                    <span className="faculty-header-avatar" aria-label={`Demo profile: ${sampleFaculty.name}`}>{sampleFaculty.initials}</span>
                    <WorkspaceHelp role="Faculty" />
                    {/* !!! Real session sign-out must be connected in App.tsx. [SD] */}
                    <button type="button" onClick={onBackToSignIn}><PortalIcon name="log-out" />Sign out</button>
                </div>
            </header>
            {activePage === "dashboard" ? <section className="faculty-dashboard-heading" aria-label="Faculty workspace">
                <CampusBanner title="Faculty Assessment Portal" subtitle={sampleFaculty.semester} />
                {data && <label>Semester<select value={semesterId} onChange={(event) => setSemesterId(event.target.value)}>
                    {data.semesters.map((semester) => <option key={semester.id} value={semester.id}>{semester.label}</option>)}
                </select></label>}
            </section> : <CampusBanner title="Faculty Assessment Portal" subtitle={sampleFaculty.semester} />}
            <main id="faculty-content" className="faculty-content faculty-content-full" tabIndex={-1}>
                <div className="faculty-toolbar">
                    <nav aria-label="Faculty navigation">{facultyMenu.map(({ id, label, icon }) => <button key={id} type="button"
                        aria-label={label} aria-current={activePage === id ? "page" : undefined} onClick={() => { setAssessmentLinkFilter(null); setReviewLinkSemester(""); setActivePage(id) }}>
                        <PortalIcon name={icon} /><span className="faculty-nav-full">{label}</span><span className="faculty-nav-short" aria-hidden="true">{{ dashboard: "Dashboard", assessments: "My work", roster: "Roster", report: "Final report", reviews: "Reviews", archive: "Archive" }[id]}</span>
                    </button>)}</nav>
                </div>
                {loadError && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3">{loadError}</p>}
                {!data && !loadError && <p role="status" className="mb-3">Loading fictional records from Django…</p>}
                {activePage === "dashboard" && data && <div className="faculty-dashboard-content">
                    <section className="faculty-summary-grid" aria-label="Semester overview">
                        {[
                            { label: "Assigned assessments", value: total, icon: "clipboard-list", tone: "blue" },
                            { label: "Ready for review", value: sampleTasks.filter((task) => task.ready).length, icon: "file-text", tone: "amber" },
                            { label: "Submitted / archived", value: complete, icon: "circle-check", tone: "teal" },
                            { label: "Peer reviews assigned", value: assignedReviews.length, icon: "users", tone: "violet" },
                        ].map((item) => <button type="button" key={item.label} aria-label={`View ${item.label.toLowerCase()}`} onClick={() => item.tone === "violet" ? openReviewList() : openAssessmentList(item.tone === "amber" ? ["ready_for_review"] : item.tone === "teal" ? ["submitted", "archived"] : [])} className={`faculty-summary-card faculty-summary-${item.tone}`}>
                            {item.tone === "teal" ? <div className="faculty-progress-ring" role="progressbar" aria-label="Semester reporting progress"
                                aria-valuemin={0} aria-valuemax={100} aria-valuenow={total ? percentage : undefined}
                                aria-valuetext={total ? `${complete} of ${total} assessments submitted or archived` : "No assessments this semester"}>
                                <svg viewBox="0 0 44 44" aria-hidden="true"><circle className="faculty-ring-track" cx="22" cy="22" r="18" /><circle className="faculty-ring-value" cx="22" cy="22" r="18" pathLength="100" strokeDasharray={`${percentage} 100`} /></svg>
                                <span>{total ? `${percentage}%` : "--"}</span>
                            </div> : <span className="faculty-summary-icon"><PortalIcon name={item.icon} /></span>}
                            <div><strong>{item.value}</strong><span className="faculty-metric-label">{item.label}</span></div>
                        </button>)}
                    </section>
                    <div className="faculty-dashboard-grid">
                        <div className="faculty-dashboard-main">
                            <section className="faculty-card faculty-priority-card" aria-labelledby="faculty-attention-title">
                                <div className="faculty-card-heading"><h2 id="faculty-attention-title"><PortalIcon name="bell" />Needs your attention</h2><span>{sampleTasks.length} tasks</span></div>
                                <div className="faculty-task-list" role="region" aria-label="Tasks needing attention">
                                    {sampleTasks.map((task) => <article key={task.id} className="faculty-task">
                                        <div className="faculty-task-title"><p>{task.course.split(" · ")[0]}</p><h3>{task.title}</h3></div>
                                        <span className={`faculty-status ${task.ready ? "faculty-status-ready" : "faculty-status-attention"}`}>{task.status}</span>
                                        <time dateTime={task.date}>Due {task.due}</time>
                                        <button type="button" className="faculty-action" onClick={() => openReport(task.id)} aria-label={`${task.ready ? "Review" : "Continue"} ${task.title}`}>
                                            {task.ready ? "Review" : "Continue"}
                                        </button>
                                    </article>)}
                                    {!sampleTasks.length && <p role="status" className="faculty-panel-empty">No unfinished assessments this semester.</p>}
                                </div>
                                {sampleTasks.length > 3 && <div className="faculty-panel-footer"><span>{sampleTasks.length} tasks · Scroll for more</span><button type="button" className="faculty-text-link" onClick={() => openAssessmentList()}>View all tasks<PortalIcon name="chevron-right" /></button></div>}
                            </section>
                            <section className="faculty-shared-sections" aria-label="Courses, reports and activity">
                                <div className="faculty-section-headers">
                                    {([
                                        { id: "courses", label: "Your courses", icon: "graduation-cap" },
                                        { id: "reports", label: "Recent reports", icon: "archive" },
                                        { id: "activity", label: "Recent activity", icon: "clock" },
                                    ] as const).map((section) => <button key={section.id} type="button" id={`${sectionId}-${section.id}`}
                                        aria-expanded={expandedSection === section.id} aria-controls={`${sectionId}-panel`}
                                        onClick={() => setExpandedSection((current) => current === section.id ? null : section.id)}>
                                        <PortalIcon name={section.icon} /><span>{section.label}</span><PortalIcon name="chevron-down" className="faculty-disclosure-chevron" />
                                    </button>)}
                                </div>
                                {expandedSection && <div id={`${sectionId}-panel`} role="region" aria-labelledby={`${sectionId}-${expandedSection}`} className="faculty-shared-panel">
                                    {expandedSection === "courses" && <div className="faculty-disclosure-body">
                                        <label className="faculty-list-search"><PortalIcon name="search" /><span className="sr-only">Search courses</span><input type="search" placeholder="Search your courses" value={courseSearch} onChange={(event) => setCourseSearch(event.target.value)} /></label>
                                        <div className="faculty-course-grid" role="region" aria-label="Course records" tabIndex={0}>{courses.map((course) => <article key={course.code} className="faculty-course"><p className="faculty-course-code">{course.code}</p><div><h3>{course.title}</h3><p><PortalIcon name={course.icon} />{course.status}</p></div></article>)}</div>
                                        {!courses.length && <p role="status" className="faculty-panel-empty">No courses match your search.</p>}
                                        <button type="button" className="faculty-text-link" onClick={() => openAssessmentList()}>View assessments<PortalIcon name="chevron-right" /></button>
                                    </div>}
                                    {expandedSection === "reports" && <div className="faculty-disclosure-body">
                                        <label className="faculty-list-search"><PortalIcon name="search" /><span className="sr-only">Search recent reports</span><input type="search" placeholder="Course, report or status" value={reportSearch} onChange={(event) => setReportSearch(event.target.value)} /></label>
                                        <div className="faculty-record-scroll" role="region" aria-label="Recent report records" tabIndex={0}>{reports.map((report) => <article key={report.id} className="faculty-recent-report"><div><h3>{report.title}</h3><p>{report.course} · {report.archived}</p></div><button type="button" disabled className="faculty-sample-download" title="Report download is pending"><PortalIcon name="download" />PDF pending</button></article>)}{!reports.length && <p role="status" className="faculty-panel-empty">No reports match your search.</p>}</div>
                                        <button type="button" className="faculty-text-link" onClick={() => setActivePage("archive")}>View archive<PortalIcon name="chevron-right" /></button>
                                    </div>}
                                    {expandedSection === "activity" && <div className="faculty-disclosure-body">
                                        <label className="faculty-list-search"><PortalIcon name="search" /><span className="sr-only">Search recent activity</span><input type="search" placeholder="Update, person or description" value={activitySearch} onChange={(event) => setActivitySearch(event.target.value)} /></label>
                                        <div className="faculty-record-scroll" role="region" aria-label="Recent activity updates" tabIndex={0}><ol className="faculty-activity-list">{activities.map((event) => <li key={event.id}><h3>{event.title}</h3><p>{event.description}</p><p className="faculty-activity-meta">{event.actor} · <time dateTime={event.occurred_at}>{new Date(event.occurred_at).toLocaleString()}</time></p><span>{event.source === "browser_demo" ? "Browser-only demo change" : event.source === "saved_demo" ? "Saved Django demo update" : "AI-generated mock event"}</span></li>)}</ol>{!activities.length && <p role="status" className="faculty-panel-empty">{activityEvents.length ? "No activity matches your search." : "No recent updates."}</p>}</div>
                                        <p className="faculty-activity-note">Demo activity · Not a production audit log.</p>
                                    </div>}
                                </div>}
                            </section>
                        </div>
                        <aside className="faculty-dashboard-aside" aria-label="Deadlines and peer reviews">
                            <FacultyDeadlineCalendar key={semesterId} tasks={sampleTasks} onOpenReport={openReport} onViewAll={() => setActivePage("assessments")} />
                            <section className="faculty-card"><h2><PortalIcon name="users" />Peer reviews</h2><div className="faculty-peer-summary"><p><strong>{assignedReviews.length}</strong> assigned</p><span>Awaiting your review this semester</span><button type="button" className="faculty-secondary-action" onClick={openReviewList}>Open peer reviews</button></div></section>
                        </aside>
                    </div>
                </div>}
                {activePage !== "dashboard" && <section className="faculty-detail-page">
                    <h2 className="faculty-page-title">{pageTitle}</h2>
                    {activePage === "assessments" && <MyAssessmentsPage key={JSON.stringify(assessmentLinkFilter)} onOpenRoster={openRoster} initialSemesterId={assessmentLinkFilter?.semesterId} initialStatuses={assessmentLinkFilter?.statuses} />}
                    {activePage === "report" && <ReportPreparationPage initialAssessmentId={selectedAssessmentId} onOpenRoster={openRoster} />}
                    {activePage === "roster" && <AssessmentWorkflowPage key={selectedAssessmentId} initialStep="roster" initialAssessmentId={selectedAssessmentId} />}
                    {activePage === "reviews" && <FacultyPeerReviewsPage key={reviewLinkSemester} initialSemesterId={reviewLinkSemester} pendingOnly={Boolean(reviewLinkSemester)} />}
                    {activePage === "archive" && <FacultyArchivePage />}
                </section>}
            </main>
            <footer className="faculty-footer">{branding.universityName} · {branding.portalName}</footer>
        </div>
    )
}
