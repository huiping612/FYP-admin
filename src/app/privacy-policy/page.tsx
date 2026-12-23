import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { PrivacyContact } from "../../components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Trash Hunt",
  description: "How Trash Hunt handles account information, learning records and camera data.",
};

export default function PrivacyPolicy() {
  return <LegalPage kind="privacy" title="Privacy Policy" summary="Information for parents, guardians and players about how Trash Hunt uses personal data." sections={[
    { id:"about", title:"About Trash Hunt", content:<p>Trash Hunt is a final-year educational recycling game project designed for primary school students. This notice describes the mobile game and its related project administration website. The project team operates these services for educational gameplay and project evaluation.</p> },
    { id:"data", title:"Information we collect", content:<ul>
      <li>Account and profile: username, email address (parent or guardian contact for child accounts), selected avatar, and age or gender when provided. Earlier versions may contain a birth date.</li>
      <li>Authentication: account identifier and login information managed by Firebase Authentication.</li>
      <li>Learning activity: game and quiz sessions, answers, scores, accuracy, earned badges, streaks, and waste scan results.</li>
      <li>Technical data needed to operate the app and its connected services, such as network and device information processed by service providers.</li>
    </ul> },
    { id:"purposes", title:"How information is used", content:<ul>
      <li>Create and manage accounts, authenticate users and maintain their learning progress.</li>
      <li>Provide game rewards, quiz feedback, badges and leaderboard functionality.</li>
      <li>Maintain the service, investigate errors and support authorised project evaluation and administration.</li>
    </ul> },
    { id:"camera", title:"Camera and waste scanner", content:<><p>The AR games use the device camera to display virtual recycling activities in the real environment. The waste scanner captures an image and sends it to Roboflow for classification. Scan results may be recorded in Firestore.</p><p>Only scan waste objects. Do not capture faces, identity documents, addresses or other personal information. You may deny camera permission in device settings, but AR and scanning features may not work. The project team must confirm the image processing and retention settings with the scanner provider before wider release.</p></> },
    { id:"services", title:"Service providers and sharing", content:<><p>Trash Hunt uses external services that process information to provide app features:</p><ul>
      <li><a href="https://firebase.google.com/support/privacy">Google Firebase</a> — account authentication and Cloud Firestore storage.</li>
      <li><a href="https://roboflow.com/privacy">Roboflow</a> — processing captured waste images for classification.</li>
      <li><a href="https://policies.google.com/privacy">YouTube / Google</a> — recycling video playback and related service data.</li>
    </ul><p>These services may process information outside Malaysia. Project personnel and authorised administrators may access records for administration and evaluation. The leaderboard displays player usernames, avatars and scores to other players. Choose a nickname rather than a real full name.</p></> },
    { id:"children", title:"Children and parental permission", content:<p>Trash Hunt is intended for children aged 7–12. A parent or legal guardian should review this notice and the Terms of Use before a child participates. For any study involving children, follow the approved participant consent procedures. The in-app consent checkbox is an acknowledgement; it does not independently verify a guardian's identity. Parents may contact the project team with concerns or to withdraw permission.</p> },
    { id:"retention", title:"Security, retention and deletion", content:<><p>Account data and learning records are stored using Firebase and are intended to be accessible only as needed for app functionality and authorised administration. No system can guarantee absolute security.</p><p>The retention period and deletion procedure must be confirmed against the approved FYP evaluation plan before public release. Parents or guardians can request access, correction or deletion of their child's account and associated records, or withdrawal from the trial, by contacting the project team. Do not include passwords or sensitive child information in the request.</p></> },
    { id:"changes", title:"Changes and contact", content:<><p>We will update this notice when the application or its data practices change. Review the notice before using new versions of Trash Hunt.</p><p>For privacy questions or account and data requests: <PrivacyContact /></p><p>See also our <Link href="/terms-of-use">Terms of Use</Link>.</p></> },
  ]}/>;
}

