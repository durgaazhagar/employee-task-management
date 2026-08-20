/**
 * Simple horizontal bar-list used for the Task Status Overview (Part C) and
 * Priority Overview (Part D). Deliberately CSS-only (no chart library) per
 * the Step 7 spec: "Do not introduce a heavy dependency unnecessarily."
 */
export default function DistributionBars({ title, items }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="rounded-lg border border-ink-100 bg-white p-5">
      <h3 className="text-sm font-semibold text-ink-900">{title}</h3>

      {total === 0 ? (
        <p className="mt-4 text-sm text-ink-400">No tasks yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.label}>
              <div className="flex items-center justify-between text-xs text-ink-500">
                <span className="flex items-center gap-1.5 font-medium text-ink-700">
                  <span className={`h-2 w-2 rounded-full ${item.dotClass}`} />
                  {item.label}
                </span>
                <span>
                  {item.count} · {item.percentage}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
                <div
                  className={`h-full rounded-full ${item.barClass}`}
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
