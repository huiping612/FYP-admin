import type { ReactNode } from "react";
import Link from "next/link";
import { Leaf, ShieldCheck, FileText } from "lucide-react";
import styles from "./legal.module.css";

type LegalSection = { id: string; title: string; content: ReactNode };
type Props = {
  kind: "privacy" | "terms";
  title: string;
  summary: string;
  sections: LegalSection[];
};

// Set these to the approved public project contact and actual publication date.
export const privacyContact = "23004998@siswa.um.edu.my";
export const policyDate = "23 December 2026";
const configured = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(privacyContact);

export function PrivacyContact() {
  return configured ? (
    <a href={`mailto:${privacyContact}`}>{privacyContact}</a>
  ) : (
    <span>Contact the Trash Hunt project coordinator who invited you to the trial.</span>
  );
}

export default function LegalPage({ kind, title, summary, sections }: Props) {
  const Icon = kind === "privacy" ? ShieldCheck : FileText;
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <span className={styles.brand}><span className={styles.logo}><Leaf size={22} aria-hidden /></span>Trash Hunt</span>
          <nav aria-label="Legal pages" className={styles.nav}>
            <Link href="/privacy-policy" aria-current={kind === "privacy" ? "page" : undefined}>Privacy Policy</Link>
            <Link href="/terms-of-use" aria-current={kind === "terms" ? "page" : undefined}>Terms of Use</Link>
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <div className={styles.hero}>
          <span className={styles.heroIcon}><Icon size={28} aria-hidden /></span>
          <h1>{title}</h1>
          <p>{summary}</p>
          <div className={styles.date}>Draft for project review · {policyDate}</div>
        </div>
        <div className={styles.columns}>
          <aside className={styles.sidebar}>
            <nav aria-label="On this page">
              <h2>On this page</h2>
              {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
            </nav>
          </aside>
          <article className={styles.article}>
            {sections.map(section => (
              <section id={section.id} key={section.id} className={styles.section}>
                <h2>{section.title}</h2>
                {section.content}
              </section>
            ))}
          </article>
        </div>
      </main>
      <footer className={styles.footer}>
        <span>Trash Hunt · Educational recycling game</span>
        <Link href={kind === "privacy" ? "/terms-of-use" : "/privacy-policy"}>
          {kind === "privacy" ? "Read the Terms of Use" : "Read the Privacy Policy"} →
        </Link>
      </footer>
    </div>
  );
}
