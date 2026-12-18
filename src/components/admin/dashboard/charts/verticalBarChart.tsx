type ChartItem = {
  label: string;
  value: number;
  color?: string;
};

type Props = {
  items: ChartItem[];
  unit?: string;
  color?: string;
};

export default function VerticalBarChart({
  items,
  unit = "",
  color = "#79A477",
}: Props) {
  if (!items.length) {
    return (
      <p className="da-empty">
        No records available.
      </p>
    );
  }

  const maximum = Math.max(
    1,
    ...items.map((item) => item.value)
  );

  const step = Math.max(
    1,
    Math.ceil(maximum / 4)
  );

  const scaleMax = step * 4;

  const ticks = [
    scaleMax,
    step * 3,
    step * 2,
    step,
    0,
  ];

  return (
    <div className="da-vertical-chart-scroll">
      <div
        className="da-vertical-chart"
        style={{
          minWidth: Math.max(
            240,
            items.length * 58 + 48
          ),
        }}
      >
        {/* Y-axis */}

        <div className="da-y-axis">
          {ticks.map((tick) => (
            <span key={tick}>
              {tick}
            </span>
          ))}
        </div>

        <div className="da-vertical-content">
          <div className="da-vertical-plot">
            {/* Grid lines */}

            <div
              className="da-grid-lines"
              aria-hidden="true"
            >
              {ticks.map((tick) => (
                <div key={tick} />
              ))}
            </div>

            {/* Bars */}

            <div className="da-vertical-bars">
              {items.map((item, index) => {
                const height =
                  (item.value / scaleMax) * 100;

                return (
                  <div
                    className="da-vertical-column"
                    key={`${item.label}-${index}`}
                    title={
                      `${item.label}: ` +
                      `${item.value} ${unit}`
                    }
                  >
                    <div
                      className="da-vertical-bar"
                      style={{
                        height: `${height}%`,
                        backgroundColor:
                          item.color ?? color,
                      }}
                    >
                      <span className="da-vertical-value">
                        {item.value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-axis */}

          <div className="da-x-axis">
            {items.map((item, index) => (
              <span
                key={`${item.label}-${index}`}
                title={item.label}
              >
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}