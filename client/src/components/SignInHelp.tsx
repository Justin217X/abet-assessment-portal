/**
 * File: SignInHelp.tsx
 * Purpose: Shares short sign-in guidance in an expandable section.
 * !!! Sign-in, password recovery and the support contact are not connected yet. [SD]
 * !!! TODO: Update this guidance when the approved sign-in flows are working. [SD]
 */
import { PortalIcon } from "./PortalIcon"
import "../styles/SignInHelp.css"

export function SignInHelp() {
    return <details className="sign-in-help">
        <summary><PortalIcon name="circle-question-mark" />Need help signing in?<PortalIcon name="chevron-down" /></summary>
        <div>
            <h3>Which option should I choose?</h3>
            <p>Sign in with Penn State previews university sign-in. Sign in to Portal previews local evaluator sign-in.</p>
            <h3>Why can't I sign in?</h3>
            <p>Both options are previews. Authentication and password recovery are not connected yet. Disabled fields and buttons cannot submit credentials.</p>
            <h3>Need access or more help?</h3>
            <p>A support contact has not been configured. Use the agreed project or course communication channel for now. Include the page and error message, but never passwords, access tokens or student records.</p>
        </div>
    </details>
}
