/**
 * File: CoordinatorActivityPage.tsx
 * Purpose: Shares dated Coordinator and Administrator updates with search, filters and verified record links.
 * !!! Demo activity is not a production audit log. Server identity and history checks are pending. [SD]
 *
 * Shows local dates and times. Filters narrow the list, and record links
 * appear only when the related record exists.
 */
import { useEffect, useState } from "react"
import { loadPortalData } from "../api/portalData"
import type { ActivityEvent, PortalData } from "../api/portalData"
import { activityChanged, readDemoActivity } from "../api/demoActivity"
import { PortalIcon } from "./PortalIcon"

type RecordKind = "assessment" | "report" | "review" | "schedule"
type Props = { role?: "coordinator" | "admin"; onOpenRecord?: (kind: RecordKind, id: string) => void }
function localDay(value: string) {
    const date = new Date(value)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
function sourceLabel(source: ActivityEvent["source"]) {
    return source === "saved_demo" ? "Saved Django demo update" : source === "browser_demo" ? "Browser-only preview" : "AI-generated example"
}
export function CoordinatorActivityPage({ onOpenRecord, role = "coordinator" }: Props) {
    const roleLabel = role === "admin" ? "Administrator" : "Coordinator"
    const [data, setData] = useState<PortalData | null>(null)
    const [error, setError] = useState("")
    const [localEvents, setLocalEvents] = useState(readDemoActivity)
    const [search, setSearch] = useState("")
    const [kind, setKind] = useState("")
    const [from, setFrom] = useState("")
    const [to, setTo] = useState("")
    const [summary, setSummary] = useState("all")
    const [selection, setSelection] = useState("")
    const [refreshing, setRefreshing] = useState(false)
    useEffect(() => {
        const controller = new AbortController()
        loadPortalData(controller.signal).then(setData).catch((reason: unknown) => {
            if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load activity.")
        })
        return () => controller.abort()
    }, [])
    useEffect(() => {
        const update = () => setLocalEvents(readDemoActivity())
        window.addEventListener(activityChanged, update)
        window.addEventListener("storage", update)
        return () => { window.removeEventListener(activityChanged, update); window.removeEventListener("storage", update) }
    }, [])
    async function refresh() {
        setRefreshing(true); setError("")
        try { setData(await loadPortalData(new AbortController().signal)); setLocalEvents(readDemoActivity()) }
        catch (reason) { setError(reason instanceof Error ? reason.message : "Could not refresh activity.") }
        finally { setRefreshing(false) }
    }
    if (!data) return error ? <p role="alert">{error}</p> : <p role="status">Loading {roleLabel} activity...</p>
    const events = [...data.activity, ...localEvents].filter((event) => event.roles.includes(role)).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    const today = localDay(new Date().toISOString())
    const base = events.filter((event) => (!kind || event.kind === kind) && (!from || localDay(event.occurred_at) >= from) && (!to || localDay(event.occurred_at) <= to) && `${event.title} ${event.description} ${event.actor} ${event.kind} ${event.entity_id ?? ""} ${sourceLabel(event.source)}`.toLowerCase().includes(search.trim().toLowerCase()))
    const visible = base.filter((event) => summary === "all" || (summary === "today" ? localDay(event.occurred_at) === today : summary === "saved" ? event.source === "saved_demo" : event.source === "browser_demo"))
    const selected = events.find((event) => event.id === selection)
    const record = (event: ActivityEvent): { kind: RecordKind; id: string; label: string } | undefined => {
        const id = event.entity_id
        if (!id) return
        if (data.assessments.some((row) => row.id === id)) return { kind: "assessment", id, label: "View assessment" }
        if (data.reports.some((row) => row.id === id)) return { kind: "report", id, label: "View report record" }
        if (data.peer_reviews.some((row) => row.id === id)) return { kind: "review", id, label: "View peer review" }
        if (data.schedules.some((row) => row.id === id)) return { kind: "schedule", id, label: "View schedule" }
    }
    const selectedRecord = selected && onOpenRecord ? record(selected) : undefined
    return <div className="coordinator-schedules coordinator-activity-page">
        <div className="coordinator-schedules-toolbar"><p className="coordinator-schedule-note">Dates and times use your browser's timezone.</p><button type="button" className="coordinator-activity-refresh" onClick={refresh} disabled={refreshing}><PortalIcon name="clock" />{refreshing ? "Refreshing..." : "Refresh updates"}</button></div>
        {error && <p role="alert">{error}</p>}
        <div className="coordinator-metrics" aria-label={`${roleLabel} activity summary`}>{[
            { label: "All matching updates", count: base.length, tone: "blue", filter: "all", icon: "clock" },
            { label: "Updates today", count: base.filter((event) => localDay(event.occurred_at) === today).length, tone: "amber", filter: "today", icon: "calendar-days" },
            { label: "Saved demo updates", count: base.filter((event) => event.source === "saved_demo").length, tone: "teal", filter: "saved", icon: "circle-check" },
            { label: "Browser-only updates", count: base.filter((event) => event.source === "browser_demo").length, tone: "violet", filter: "browser", icon: "file-text" },
        ].map((item) => <button type="button" key={item.filter} className={`coordinator-metric coordinator-metric-${item.tone}`} aria-label={`Show ${item.label.toLowerCase()}`} aria-pressed={summary === item.filter} onClick={() => { setSummary(item.filter); setSelection("") }}><span className="coordinator-metric-icon"><PortalIcon name={item.icon} /></span><div><strong>{item.count}</strong><span className="coordinator-metric-label">{item.label}</span></div></button>)}</div>
        <div className="coordinator-activity-filters"><label>Event type<select value={kind} onChange={(event) => setKind(event.target.value)}><option value="">All types</option>{[...new Set(events.map((event) => event.kind))].sort().map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label><label>From date<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>To date<input type="date" min={from || undefined} value={to} onChange={(event) => setTo(event.target.value)} /></label><label className="coordinator-activity-search"><span className="sr-only">Search {roleLabel} activity</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Update, person or record" /></label><button type="button" onClick={() => { setKind(""); setFrom(""); setTo(""); setSearch(""); setSummary("all") }}>Clear filters</button></div>
        {from && to && from > to && <p role="alert" className="coordinator-schedule-note">The end date must be on or after the start date.</p>}
        {summary !== "all" && <div className="coordinator-schedule-filter-note"><span>Summary filter: {summary === "today" ? "Updates today" : summary === "saved" ? "Saved Django demo updates" : "Browser-only previews"}</span><button type="button" onClick={() => setSummary("all")}>Clear summary filter</button></div>}
        <div className="coordinator-schedules-layout"><section className="coordinator-schedules-list"><header><h3><PortalIcon name="clock" />Activity history</h3><span>{visible.length} of {base.length} updates</span></header><div className="coordinator-schedules-scroll" role="region" aria-label={`${roleLabel} activity records`} tabIndex={0}><table><thead><tr><th scope="col">Activity date / Time</th><th scope="col">Update</th><th scope="col">Person / Source</th><th scope="col">Action</th></tr></thead><tbody>{visible.map((event) => <tr key={event.id} className={selection === event.id ? "is-selected" : ""}><td className="coordinator-activity-date"><time dateTime={event.occurred_at}><strong>{new Date(event.occurred_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</strong><span>{new Date(event.occurred_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span></time></td><th scope="row"><span className="coordinator-record-kind coordinator-kind-task">{event.kind.replaceAll("_", " ")}</span><strong>{event.title}</strong><span>{event.description}</span></th><td>{event.actor}<span className={`coordinator-event-source coordinator-event-${event.source}`}>{sourceLabel(event.source)}</span></td><td><button type="button" aria-label={`View activity: ${event.title}`} aria-pressed={selection === event.id} onClick={() => setSelection(event.id)}>View update</button></td></tr>)}</tbody></table>{!visible.length && <p role="status" className="coordinator-empty">No activity matches your search and filters.</p>}</div></section>
            <section className="coordinator-schedule-details" aria-label={`${roleLabel} activity details`}><header><h3><PortalIcon name="file-text" />Update details</h3></header><div>{selected ? <><h4>{selected.title}</h4><dl><div><dt>Activity date</dt><dd>{new Date(selected.occurred_at).toLocaleDateString()}</dd></div><div><dt>Activity time</dt><dd>{new Date(selected.occurred_at).toLocaleTimeString()}</dd></div><div><dt>Timezone</dt><dd>{Intl.DateTimeFormat().resolvedOptions().timeZone}</dd></div><div><dt>Recorded person</dt><dd>{selected.actor}</dd></div><div><dt>Type</dt><dd>{selected.kind.replaceAll("_", " ")}</dd></div><div><dt>Source</dt><dd>{sourceLabel(selected.source)}</dd></div><div><dt>Linked record ID</dt><dd className="coordinator-activity-record-id">{selected.entity_id ?? "Not recorded"}</dd></div></dl><p className="coordinator-work-detail">{selected.description}</p>{selectedRecord ? <div className="coordinator-task-actions"><button type="button" onClick={() => onOpenRecord?.(selectedRecord.kind, selectedRecord.id)}>{selectedRecord.label}</button></div> : <p className="coordinator-schedule-note">No supported related-record link is available for this update.</p>}<p className="coordinator-schedule-note">{selected.source === "browser_demo" ? "This preview event is stored only in this browser. It does not confirm a server save." : selected.source === "saved_demo" ? "This update came from the local Django demo records. It is not a production audit event." : "This is an AI-generated fictional history example, not an actual university action."}</p></> : <p>Select an update to see its date, time, source, description and available related-record link.</p>}</div></section>
        </div><p className="coordinator-schedule-note">Demo activity history only. Saved local changes, AI-generated examples and browser previews are labeled separately. Production audit logging and access checks remain pending.</p>
    </div>
}
