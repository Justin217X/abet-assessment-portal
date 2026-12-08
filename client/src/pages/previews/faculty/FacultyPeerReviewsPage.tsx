/**
 * File: FacultyPeerReviewsPage.tsx
 * Purpose: Opens the Faculty peer-review list.
 *
 * !!! This file opens FacultyRecordBrowser.tsx; it does not save reviews itself. [SD]
 *
 * !!! TODO:
 * - FacultyRecordBrowser.tsx: Replace the fixed demo user with the signed-in user.
 * - api/portalData.ts and Django: Connect real review records and checked saving.
 * - Keep assigned reviews separate from feedback on the Faculty user's own reports.
 * [SD]
 */

import { FacultyRecordBrowser } from "./FacultyRecordBrowser"

export function FacultyPeerReviewsPage({ initialSemesterId = "", pendingOnly = false }: { initialSemesterId?: string; pendingOnly?: boolean }) {

    // Reuse the shared page so its loading and saving code stay in one place.
    return <FacultyRecordBrowser kind="reviews" initialSemesterId={initialSemesterId} pendingOnly={pendingOnly} />
}
