import { Suspense } from "react";
import { connection } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { Users, Gamepad2, ScanLine, Target, Activity, Leaf, RefreshCw } from "lucide-react";

const DAY_MS = 86_400_000;
const MAX_RECENT_DOCS = 1000;

type ActivityItem = { id: string; title: string; subtitle: string; time: Date; kind: "game" | "scan" };
type ChartDay = { key: string; label: string; games: number; scans: number };

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "object" && value !== null && "toDate" in value && typeof value.toDate === "function") {
    const date = value.toDate() as Date;
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}
function getGameName(value: unknown): string {
  const text = String(value ?? "").toLowerCase();
  if (text.includes("sort")) return "Waste Sorting";
  if (text.includes("clean")) return "Clean Up";
  if (text.includes("match")) return "Waste Match";
  return "Other";
}
function dateKey(date: Date): string { return date.toISOString().slice(0, 10); }
function timeLabel(date: Date): string { return date.toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "short" }); }

async function DashboardData() {
  await connection();
  let counts: number[];
  try {
    counts = await Promise.all(["users", "gameSessions", "scannerResults"].map(async collection =>
      (await adminDb.collection(collection).count().get()).data().count
    ));
  } catch (error) {
    console.error("Dashboard totals failed:", error);
    return <p className="th-error">Unable to load Firestore statistics. Check your server logs and Firebase Admin credentials.</p>;
  }

  // Recent charts are illustrative of the fetched sample, not guaranteed complete totals.
  let games: FirebaseFirestore.QueryDocumentSnapshot[] = [];
  let scans: FirebaseFirestore.QueryDocumentSnapshot[] = [];
  let recentLoadError = false;
  try {
    const [gameSnapshot, scanSnapshot] = await Promise.all([
      adminDb.collection("gameSessions").limit(MAX_RECENT_DOCS).get(),
      adminDb.collection("scannerResults").limit(MAX_RECENT_DOCS).get(),
    ]);
    games = gameSnapshot.docs;
    scans = scanSnapshot.docs;
  } catch (error) {
    console.error("Dashboard recent records failed:", error);
    recentLoadError = true;
  }

  const now = Date.now();
  const start = now - 7 * DAY_MS;
  const todayUTC = new Date(now);
  todayUTC.setUTCHours(0, 0, 0, 0);
  const days: ChartDay[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(todayUTC.getTime() - (6 - index) * DAY_MS);
    return { key: dateKey(date), label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }), games: 0, scans: 0 };
  });
  const daysByKey = new Map(days.map(day => [day.key, day]));
  const popularity: Record<string, number> = { "Waste Sorting": 0, "Clean Up": 0, "Waste Match": 0 };
  const recent: ActivityItem[] = [];
  let last24Games = 0;
  let last24Scans = 0;

  for (const document of games) {
    const record = document.data();
    const time = toDate(record.timestamp ?? record.createdAt ?? record.playedAt ?? record.startTime);
    const name = getGameName(record.gameType ?? record.gameName ?? record.game);
    if (!time) continue;
    if (time.getTime() >= now - DAY_MS && time.getTime() <= now) last24Games++;
    if (time.getTime() >= start && time.getTime() <= now) {
      const chartDay = daysByKey.get(dateKey(time));
      if (chartDay) chartDay.games++;
      if (name in popularity) popularity[name]++;
    }
    recent.push({ id: `game-${document.id}`, title: `${name} game session`, subtitle: "Game session", time, kind: "game" });
  }
  for (const document of scans) {
    const record = document.data();
    const time = toDate(record.timestamp ?? record.createdAt);
    if (!time) continue;
    if (time.getTime() >= now - DAY_MS && time.getTime() <= now) last24Scans++;
    if (time.getTime() >= start && time.getTime() <= now) {
      const chartDay = daysByKey.get(dateKey(time));
      if (chartDay) chartDay.scans++;
    }
    recent.push({ id: `scan-${document.id}`, title: `Waste scanned: ${String(record.categoryName ?? "Unknown")}`, subtitle: "Waste scanner", time, kind: "scan" });
  }

  const maxBar = Math.max(1, ...days.flatMap(day => [day.games, day.scans]));
  const totalPopular = Object.values(popularity).reduce((sum, count) => sum + count, 0);
  const statCards = [
    { label: "Total users", value: counts[0].toLocaleString(), icon: Users, tone: "green", note: "Registered players" },
    { label: "Total game sessions", value: counts[1].toLocaleString(), icon: Gamepad2, tone: "blue", note: "All recorded sessions" },
    { label: "Total waste scans", value: counts[2].toLocaleString(), icon: ScanLine, tone: "orange", note: "All recorded scans" },
    { label: "Scan accuracy", value: "N/A", icon: Target, tone: "purple", note: "Needs verified scan outcomes" },
  ];
  return (
    <>
      <div className="th-kicker">YOUR COMMUNITY AT A GLANCE</div>
      <div className="th-page-heading"><div><h1 className="th-title">Dashboard.</h1><p className="th-subtitle">A clear view of your community and what’s happening in Trash Hunt.</p></div><a href="/dashboard" className="th-refresh"><RefreshCw size={14} /> Refresh</a></div>
      <div className="th-stats">{statCards.map(({ label, value, icon: Icon, tone, note }) => <div className="th-card th-stat" key={label}><div className="th-stat-top"><span>{label}</span><span className={`th-stat-icon ${tone}`}><Icon size={20} /></span></div><strong>{value}</strong><small>{note}</small></div>)}</div>
      <section className="th-green-box th-now"><div><div className="th-kicker"><Activity size={13} /> ACTIVITY PREVIEW</div><h2>Happening now</h2><p>Recorded activity from the loaded sample.</p></div><div className="th-now-metric"><span>Game sessions</span><strong>{last24Games}</strong><small>Past 24 hours · sampled</small></div><div className="th-now-metric"><span>Waste scans</span><strong>{last24Scans}</strong><small>Past 24 hours · sampled</small></div></section>
      <div className="th-grid"><section className="th-card th-section"><div className="th-card-heading"><div><h2>Community activity</h2><p>Game sessions and waste scans</p></div><span className="th-period">Past 7 days</span></div><div className="th-chart">{days.map(day => <div className="th-day" key={day.key}><div className="th-bars"><div className="th-bar" style={{ height: `${day.games / maxBar * 100}%` }} title={`${day.games} game sessions`} /><div className="th-bar scan" style={{ height: `${day.scans / maxBar * 100}%` }} title={`${day.scans} waste scans`} /></div><span>{day.label}</span></div>)}</div><div className="th-legend"><span><i className="th-dot" /> Game sessions</span><span><i className="th-dot scan" /> Waste scans</span></div></section><section className="th-card th-section"><div className="th-card-heading"><div><h2>Game popularity</h2><p>Sessions by game · past 7 days</p></div><Gamepad2 size={18} className="th-soft-icon" /></div><div className="th-popularity">{Object.entries(popularity).map(([name, count], index) => { const percentage = totalPopular ? Math.round(count / totalPopular * 100) : 0; return <div key={name}><div className="th-pop"><span><span className={`th-game-symbol game-${index}`}>{index === 0 ? "♻" : index === 1 ? "✦" : "◇"}</span>{name}</span><strong>{percentage}%</strong></div><div className="th-progress"><div className={`progress-${index}`} style={{ width: `${percentage}%` }} /></div></div>; })}</div></section></div>
      <div className="th-grid"><section className="th-card th-section"><div className="th-card-heading"><div><h2>Recent activity</h2><p>Latest recorded sessions and scans</p></div><Activity size={18} className="th-soft-icon" /></div>{recent.sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 5).map(item => <div className="th-recent" key={item.id}><span className={`th-activity-icon ${item.kind}`} >{item.kind === "game" ? <Gamepad2 size={16} /> : <ScanLine size={16} />}</span><div><strong>{item.title}</strong><small>{item.subtitle}</small></div><time>{timeLabel(item.time)}</time></div>)}{recent.length === 0 && <p className="th-empty">{recentLoadError ? "Unable to load recent activity." : "No recent activity found."}</p>}</section><section className="th-green-box th-engagement"><div className="th-kicker"><Leaf size={14} /> COMMUNITY ENGAGEMENT</div><h2>A little play.<br />A lasting impact.</h2><strong>{counts[0].toLocaleString()} <span>registered players</span></strong><p>Learning better habits, one game at a time.</p><div className="th-engagement-footer"><span className="th-header-dot" /> Community statistics from Firestore</div></section></div>
      <p className="th-sample-note">Activity charts, popularity and recent activity use up to 1,000 fetched documents per collection. They may be incomplete when collections are larger; total cards use Firestore aggregate counts.</p>
    </>
  );
}

export default function DashboardPage() {
  return <Suspense fallback={null}><DashboardData /></Suspense>;
}
