// import { Layers } from "lucide-react";

// import type {
//   DashboardStatistics,
// } from "@/services/dashboardService";

// type Props = {
//   records: DashboardStatistics["difficultyPerformance"];
// };

// const COLORS = [
//   "#56866A",
//   "#D4AC75",
//   "#8FAFC5",
//   "#A89AC5",
// ];


// // =====================================================
// // HELPERS
// // =====================================================

// function getDifficultyOrder(name: string): number {
//   const normalized = name.toLowerCase();

//   if (
//     normalized.includes("beginner") ||
//     normalized.includes("easy")
//   ) {
//     return 1;
//   }

//   if (
//     normalized.includes("intermediate") ||
//     normalized.includes("medium")
//   ) {
//     return 2;
//   }

//   if (
//     normalized.includes("advanced") ||
//     normalized.includes("hard")
//   ) {
//     return 3;
//   }

//   return 4;
// }

// function getGameOrder(name: string): number {
//   const normalized = name.toLowerCase();

//   if (normalized.includes("sort")) return 1;
//   if (normalized.includes("match")) return 2;

//   return 3;
// }

// function getGameColor(
//   name: string,
//   index: number
// ): string {
//   const normalized = name.toLowerCase();

//   if (normalized.includes("sort")) {
//     return "#56866A";
//   }

//   if (normalized.includes("match")) {
//     return "#D4AC75";
//   }

//   return COLORS[index % COLORS.length];
// }

// // =====================================================
// // DIFFICULTY ANALYSIS
// // =====================================================

// export default function DifficultyAnalysis({
//   records,
// }: Props) {
//   const games = Array.from(
//     new Set(records.map((record) => record.game))
//   ).sort(
//     (a, b) =>
//       getGameOrder(a) - getGameOrder(b) ||
//       a.localeCompare(b)
//   );

//   const difficulties = Array.from(
//     new Set(
//       records.map((record) => record.difficulty)
//     )
//   ).sort(
//     (a, b) =>
//       getDifficultyOrder(a) -
//         getDifficultyOrder(b) ||
//       a.localeCompare(b)
//   );

//   // Find the lowest recorded accuracy
//   const lowestAccuracy = records
//     .filter((record) => record.accuracy !== null)
//     .sort(
//       (a, b) =>
//         (a.accuracy ?? 0) -
//         (b.accuracy ?? 0)
//     )[0];

//   return (
//     <section className="da-card da-section da-performance-panel">
//       {/* Section header */}
//       <div className="da-section-header">
//         <div>
//           <h2>Difficulty Analysis</h2>

//           <p>
//             Compare game accuracy across difficulty levels.
//           </p>
//         </div>

//         <Layers size={19} />
//       </div>

//       {records.length > 0 ? (
//         <>
//           {/* Game legend */}
//           <div className="da-difficulty-game-legend">
//             {games.map((game, index) => (
//               <span key={game}>
//                 <i
//                   style={{
//                     backgroundColor: getGameColor(
//                       game,
//                       index
//                     ),
//                   }}
//                 />

//                 {game}
//               </span>
//             ))}
//           </div>

//           {/* Difficulty groups */}
//           <div className="da-difficulty-groups">
//             {difficulties.map((difficulty) => (
//               <div
//                 className="da-difficulty-group"
//                 key={difficulty}
//               >
//                 <h3>{difficulty}</h3>

//                 {games.map((game, index) => {
//                   const record = records.find(
//                     (item) =>
//                       item.game === game &&
//                       item.difficulty === difficulty
//                   );

//                   const accuracy =
//                     record?.accuracy ?? null;

//                   const sessions =
//                     record?.sessions ?? 0;

//                   const color = getGameColor(
//                     game,
//                     index
//                   );

//                   return (
//                     <div
//                       className="da-difficulty-bar-row"
//                       key={game}
//                     >
//                       {/* Game and accuracy */}
//                       <div className="da-difficulty-bar-label">
//                         <span>{game}</span>

//                         <strong>
//                           {accuracy === null
//                             ? "—"
//                             : `${accuracy.toFixed(1)}%`}
//                         </strong>
//                       </div>

//                       {/* Horizontal bar */}
//                       <div
//                         className="da-difficulty-bar-track"
//                         aria-hidden="true"
//                       >
//                         {accuracy !== null && (
//                           <div
//                             className="da-difficulty-bar-fill"
//                             style={{
//                               width: `${
//                                 Math.max(
//                                   0,
//                                   Math.min(100, accuracy)
//                                 )
//                               }%`,

//                               backgroundColor: color,
//                             }}
//                           />
//                         )}
//                       </div>

//                       {/* Session information */}
//                       <div className="da-difficulty-session">
//                         {record ? (
//                           <>
//                             {sessions}{" "}
//                             {sessions === 1
//                               ? "session"
//                               : "sessions"}

//                             {sessions === 1 && (
//                               <span className="da-limited-data">
//                                 Limited data
//                               </span>
//                             )}

//                             {accuracy === null && (
//                               <span>
//                                 No valid accuracy
//                               </span>
//                             )}
//                           </>
//                         ) : (
//                           "No sessions"
//                         )}
//                       </div>
//                     </div>
//                   );
//                 })}
//               </div>
//             ))}
//           </div>

//           {/* Dynamic insight */}
//           {lowestAccuracy &&
//             lowestAccuracy.accuracy !== null && (
//               <div className="da-chart-insight warning">
//                 <Layers size={17} />

//                 <p>
//                   Lowest recorded accuracy:{" "}

//                   <strong>
//                     {lowestAccuracy.game}
//                   </strong>

//                   {" "}({lowestAccuracy.difficulty}) at{" "}

//                   <strong>
//                     {lowestAccuracy.accuracy.toFixed(1)}%
//                   </strong>

//                   . Based on{" "}
//                   {lowestAccuracy.sessions}{" "}
//                   {lowestAccuracy.sessions === 1
//                     ? "session"
//                     : "sessions"}
//                   .
//                 </p>
//               </div>
//             )}

//           <p className="da-note">
//             Consider the number of recorded sessions when
//             interpreting accuracy.
//           </p>
//         </>
//       ) : (
//         <p className="da-empty">
//           No difficulty records available.
//         </p>
//       )}
//     </section>
//   );
// }