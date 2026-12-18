export default function AnalyticsBar({
  label,
  value,
  max,
  display,
  tone = "green",
}: {
  label: string;
  value: number;
  max: number;
  display: string;
  tone?: "green" | "orange" | "blue";
}) {
  const width =
    max > 0
      ? Math.max(
          0,
          Math.min(100, (value / max) * 100)
        )
      : 0;

  return (
    <div className="da-bar-row">
      <div className="da-bar-label">
        <span>{label}</span>
        <strong>{display}</strong>
      </div>

      <div className="da-bar-track">
        <div
          className={`da-bar-fill ${tone}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}