/**
 * File: MockEvidencePdfPreview.tsx
 * Purpose: Loads and displays a PDF of fictional student work.
 *
 * !!! These PDFs contain fictional work, not original Canvas files. [SD]
 *
 * !!! TODO:
 * - Remove from the live evidence workflow
 * - Replace with original approved files
 * [SD]
 */

import { useEffect, useState } from "react"

type Props = { evidenceId: string; studentName: string }
type PreviewState = { status: "loading" | "error" | "ready"; url?: string }

export function MockEvidencePdfPreview({ evidenceId, studentName }: Props) {
    const [preview, setPreview] = useState<PreviewState>({ status: "loading" })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        const controller = new AbortController()

        // Keep the temporary PDF link so it can be removed when the preview closes.
        let objectUrl: string | undefined
        async function loadPdf() {
            try {
                const response = await fetch(`/api/demo/evidence/${encodeURIComponent(evidenceId)}/pdf/`, { signal: controller.signal, cache: "no-store" })
                if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) throw new Error("PDF unavailable")
                const blob = await response.blob()
                if (controller.signal.aborted) return
                objectUrl = URL.createObjectURL(blob)
                setPreview({ status: "ready", url: objectUrl })
            } catch {
                if (!controller.signal.aborted) setPreview({ status: "error" })
            }
        }
        void loadPdf()
        return () => {
            controller.abort()
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [evidenceId, attempt])

    if (preview.status === "loading") return <p role="status" className="py-8 text-center text-sm text-slate-600">Loading mock PDF…</p>
    if (preview.status === "error") return <div role="alert" className="space-y-2 rounded border border-red-200 bg-red-50 p-4 text-sm">
        <p>The PDF could not be loaded. Check that the backend is running, then try again.</p>
        <button type="button" onClick={() => { setPreview({ status: "loading" }); setAttempt((value) => value + 1) }} className="rounded border border-slate-300 bg-white px-3 py-1">Try again</button>
    </div>
    return <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3 text-sm">
            <a href={preview.url} target="_blank" rel="noreferrer" className="text-blue-800 underline">Open PDF in new tab</a>
            <a href={preview.url} download={`${evidenceId}-preview.pdf`} className="text-blue-800 underline">Download mock PDF</a>
            <span className="text-xs text-slate-600">If the preview is blank, open or download the PDF.</span>
        </div>
        <iframe src={preview.url} title={`Mock student work PDF for ${studentName}`} className="h-[52dvh] min-h-64 w-full rounded border border-slate-300 bg-slate-100" />
    </div>
}
