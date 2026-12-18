import { DashboardStatistics } from "@/services/dashboardService";
import { ScanLine } from "lucide-react";
import VerticalBarChart from "./charts/verticalBarChart";

const COLORS = [
  "#79A477",
  "#D8AD78",
  "#8FAFC5",
  "#A89AC5",
  "#A8BA82",
  "#C6A58F",
];

export default function ScannerCategories({
  records,
  totalScans,
}: {
  records: DashboardStatistics["scannerCategories"];
  totalScans: number;
}) {
  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Most Scanned Waste Categories</h2>

          <p>
            Distribution of recorded scanner results.
          </p>
        </div>

        <ScanLine size={19} />
      </div>

      <div className="da-chart-summary">
        <div>
          <span>Total scans</span>
          <strong>{totalScans}</strong>
        </div>

        <div>
          <span>Most scanned category</span>

          <strong className="da-summary-category">
            {records[0]?.name ?? "—"}
          </strong>
        </div>
      </div>

      <VerticalBarChart
        items={records.map((item, index) => ({
          label: item.name,
          value: item.count,
          color: COLORS[index % COLORS.length],
        }))}
        unit="scans"
      />

      <div className="da-chart-legend">
        Number of recorded scans
      </div>
    </section>
  );
}