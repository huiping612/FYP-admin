import { DashboardStatistics } from "@/services/dashboardService";
import { formatPercent } from "@/utils/dashboardUtils";
import { Target } from "lucide-react";
import AnalyticsBar from "./charts/analyticsBar";

export default function ScannerConfidence({
  statistics,
}: {
  statistics: DashboardStatistics["scannerConfidence"];
}) {
  return (
    <section className="da-card da-section da-confidence-panel">
      <div className="da-section-header">
        <div>
          <h2>Scanner Confidence</h2>

          <p>
            Recognition confidence from saved results.
          </p>
        </div>

        <Target size={19} />
      </div>

      <div className="da-confidence-display">
        <strong>
          {formatPercent(
            statistics.averageConfidence
          )}
        </strong>

        <span>Average confidence</span>
      </div>
      
      <div className="da-confidence-breakdown">
        <AnalyticsBar
          label="High confidence (≥70%)"
          value={statistics.highConfidence}
          max={statistics.recordedConfidence}
          display={`${statistics.highConfidence} scans`}
        />

        <AnalyticsBar
          label="Low confidence (<70%)"
          value={statistics.lowConfidence}
          max={statistics.recordedConfidence}
          display={`${statistics.lowConfidence} scans`}
          tone="orange"
        />
      </div>

      <div className="da-confidence-footer">
        <p className="da-note">
          {statistics.recordedConfidence} results
          contain valid confidence values.
        </p>

        {statistics.missingConfidence > 0 && (
          <p className="da-note">
            {statistics.missingConfidence} results
            have missing or invalid confidence values.
          </p>
        )}

        <p className="da-note">
          Recognition confidence is not verified
          classification accuracy.
        </p>
      </div>
    </section>
  );
}