/**
 * File: FacultyDeadlineCalendar.tsx
 * Purpose: Shares the calendar and deadline list used by Faculty and Coordinator.
 * Each dashboard supplies its own dated records and page links.
 *
 * Dates open their matching deadlines. The tabs switch between the month
 * and deadline list; colors and text show how soon work is due.
 */
import { useId, useRef, useState } from "react"
import { PortalIcon } from "./PortalIcon"
import "../styles/DeadlineCalendar.css"

type Task = { id: string; title: string; course: string; date: string; due: string; context?: string }
type Props = { tasks: Task[]; onOpenReport: (id: string) => void; onViewAll: () => void; heading?: string }

// Use calendar days instead of elapsed hours when deciding urgency.
function urgency(date: string, today: string) {
    const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
    if (days < 0) return { tone: "overdue", label: "Overdue" }
    if (days === 0) return { tone: "urgent", label: "Due today" }
    if (days <= 2) return { tone: "urgent", label: days === 1 ? "Due tomorrow" : "Due in 2 days" }
    if (days <= 7) return { tone: "soon", label: "Due this week" }
    return { tone: "later", label: "Upcoming" }
}
function dateKey(year: number, month: number, day: number) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

export function FacultyDeadlineCalendar({ tasks, onOpenReport, onViewAll, heading = "Assessment deadlines" }: Props) {
    const now = new Date()
    const today = dateKey(now.getFullYear(), now.getMonth(), now.getDate())
    const [month, setMonth] = useState(() => {
        const next = tasks.find((task) => task.date >= today)?.date ?? today
        return new Date(`${next.slice(0, 7)}-01T12:00:00`)
    })
    const [view, setView] = useState<"calendar" | "deadlines">("calendar")
    const [selectedDate, setSelectedDate] = useState("")
    const listTab = useRef<HTMLButtonElement>(null)
    const id = useId()
    const year = month.getFullYear()
    const monthIndex = month.getMonth()
    const offset = new Date(year, monthIndex, 1).getDay()
    const days = new Date(year, monthIndex + 1, 0).getDate()
    const weeks = Math.ceil((offset + days) / 7)
    const visible = selectedDate ? tasks.filter((task) => task.date === selectedDate) : tasks
    const title = month.toLocaleDateString("en-US", { month: "long", year: "numeric" })
    return <section className="deadline-calendar faculty-card faculty-calendar-card">
        <h2><PortalIcon name="calendar-days" />{heading}</h2>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${view}`} tabIndex={0} className="faculty-calendar-panel">
            {view === "calendar" ? <div className="faculty-calendar">
                <div className="faculty-calendar-month"><button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}><span aria-hidden="true">&lsaquo;</span></button><strong aria-live="polite">{title}</strong><button type="button" aria-label="Next month" onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}><span aria-hidden="true">&rsaquo;</span></button></div>
                <table><caption className="sr-only">Assessment deadlines for {title}</caption><thead><tr>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead><tbody>
                    {Array.from({ length: weeks }, (_, week) => <tr key={week}>{Array.from({ length: 7 }, (_, weekday) => {
                        const day = week * 7 + weekday - offset + 1
                        if (day < 1 || day > days) return <td key={weekday} />
                        const date = dateKey(year, monthIndex, day)
                        const count = tasks.filter((task) => task.date === date).length
                        const state = urgency(date, today)
                        return <td key={weekday}><button type="button" className={`${count ? `has-deadline faculty-calendar-${state.tone}` : ""} ${date === today ? "is-today" : ""}`}
                            aria-current={date === today ? "date" : undefined} aria-label={`${new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}, ${count} ${count === 1 ? "deadline" : "deadlines"}`}
                            onClick={() => { setSelectedDate(date); setView("deadlines"); listTab.current?.focus() }}>{day}{count > 0 && <span className="faculty-calendar-dot" />}</button></td>
                    })}</tr>)}
                </tbody></table>
                <p className="faculty-calendar-legend">Dots mark due dates · Select a day for details</p>
            </div> : <div className="faculty-calendar-deadlines">
                <div className="faculty-calendar-list-heading"><strong>{selectedDate ? new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "All semester deadlines"}</strong>{selectedDate && <button type="button" onClick={() => setSelectedDate("")}>All dates</button>}</div>
                <ul className="faculty-deadlines">{visible.map((task) => {
                    const state = urgency(task.date, today)
                    return <li key={task.id} className={`faculty-deadline-${state.tone}`}><time dateTime={task.date}>{task.due}</time><div><button type="button" className="faculty-calendar-task" onClick={() => onOpenReport(task.id)}>{task.title}</button><span>{task.context ?? task.course.split(" \u00b7 ")[0]}</span><strong className="faculty-deadline-label">{state.label}</strong></div></li>
                })}</ul>
                {!visible.length && <p role="status" className="faculty-panel-empty">No assessment deadlines {selectedDate ? "on this date." : "this semester."}</p>}
            </div>}
        </div>
        <div className="faculty-calendar-footer"><div role="tablist" aria-label="Deadline view" onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault()
                const next = view === "calendar" ? "deadlines" : "calendar"
                setView(next)
                if (next === "deadlines") setSelectedDate("")
                document.getElementById(`${id}-${next}`)?.focus()
            }
        }}>
            <button id={`${id}-calendar`} type="button" role="tab" aria-selected={view === "calendar"} aria-controls={`${id}-panel`} tabIndex={view === "calendar" ? 0 : -1} onClick={() => setView("calendar")}>Calendar</button>
            <button ref={listTab} id={`${id}-deadlines`} type="button" role="tab" aria-selected={view === "deadlines"} aria-controls={`${id}-panel`} tabIndex={view === "deadlines" ? 0 : -1} onClick={() => { setSelectedDate(""); setView("deadlines") }}>Deadlines <span>{tasks.length}</span></button>
        </div><button type="button" className="faculty-calendar-view-all" onClick={onViewAll}>View all</button></div>
    </section>
}
