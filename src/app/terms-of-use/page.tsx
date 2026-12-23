import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { PrivacyContact } from "../../components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use | Trash Hunt",
  description: "Guidelines for safe and responsible use of the Trash Hunt educational game.",
};

export default function TermsOfUse() {
  return <LegalPage kind="terms" title="Terms of Use" summary="Guidelines for using Trash Hunt safely and responsibly." sections={[
    {id:"purpose",title:"Purpose of the application",content:<p>Trash Hunt is an educational recycling game developed as a final-year university project. It includes augmented reality games, quizzes, recycling videos and waste identification activities. It is intended to support learning and not replace local waste management guidance.</p>},
    {id:"permission",title:"Parent or guardian permission",content:<p>Children should use Trash Hunt with the permission and appropriate supervision of a parent or legal guardian. Parents should review these terms and our <Link href="/privacy-policy">Privacy Policy</Link> before allowing a child to participate. Participation in formal project testing is subject to the applicable study consent procedures.</p>},
    {id:"accounts",title:"Account responsibilities",content:<ul><li>Use an appropriate nickname and keep your password private.</li><li>Do not use another person's account without permission or impersonate anyone.</li><li>Do not enter unnecessary personal information or upload personal images.</li><li>Do not manipulate scores, interfere with the service or attempt to access other users' accounts.</li></ul>},
    {id:"safety",title:"Safe AR gameplay",content:<p>Play in a clear, safe area. Stay aware of your real surroundings, avoid roads, stairs and other hazards, and stop if you feel uncomfortable. Children should be supervised where appropriate. Do not touch or pick up sharp, contaminated or hazardous waste for the scanner.</p>},
    {id:"learning",title:"Learning content and scanner results",content:<p>Quiz answers, recycling guidance and scanner predictions are provided for educational purposes. The scanner can misidentify objects. Check local recycling rules and ask an adult when unsure. External educational videos are provided through YouTube and may be subject to its own terms and availability.</p>},
    {id:"rewards",title:"Points, badges and fair play",content:<p>Points and badges are virtual learning rewards. They have no monetary value. Play fairly and respect the leaderboard and other participants.</p>},
    {id:"changes",title:"Availability and changes",content:<p>Trash Hunt is a project application and may contain errors, temporary service interruptions or changes to features. The project team may update the application and these terms as development continues. Nothing in these terms is intended to remove rights available under applicable law.</p>},
    {id:"contact",title:"Contact the project team",content:<p>For questions, concerns or help with the application: <PrivacyContact /> For information about data handling, read the <Link href="/privacy-policy">Privacy Policy</Link>.</p>},
  ]}/>;
}
