/**
 * Employee Workload section — Part E.
 * Lets the Owner quickly spot heavy workloads or blocked/overdue tasks per
 * employee. Only aggregate counts are shown — no sensitive employee fields.
 */
export default function EmployeeWorkloadTable({ workload, isLoading }) {
  return (
    <div className="overflow-hidden rounded-lg border border-ink-100 bg-white">
      <div className="border-b border-ink-100 px-5 py-4">
        <h3 className="text-sm font-semibold text-ink-900">Employee Workload</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-left text-ink-500">
              <th className="px-4 py-3 font-medium">Employee</th>
              <th className="px-4 py-3 font-medium">Assigned</th>
              <th className="px-4 py-3 font-medium">Pending</th>
              <th className="px-4 py-3 font-medium">In progress</th>
              <th className="px-4 py-3 font-medium">Completed</th>
              <th className="px-4 py-3 font-medium">Blocked</th>
              <th className="px-4 py-3 font-medium">Overdue</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-500">
                  Loading workload…
                </td>
              </tr>
            )}
            {!isLoading && workload.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-500">
                  No active employees to show.
                </td>
              </tr>
            )}
            {!isLoading &&
              workload.map((row) => (
                <tr key={row.employee_id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                  <td className="px-4 py-3 font-medium text-ink-900">{row.employee_name}</td>
                  <td className="px-4 py-3 text-ink-700">{row.assigned_tasks}</td>
                  <td className="px-4 py-3 text-ink-500">{row.pending_tasks}</td>
                  <td className="px-4 py-3 text-ink-500">{row.in_progress_tasks}</td>
                  <td className="px-4 py-3 text-ink-500">{row.completed_tasks}</td>
                  <td className="px-4 py-3">
                    {row.blocked_tasks > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                        {row.blocked_tasks}
                      </span>
                    ) : (
                      <span className="text-ink-300">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {row.overdue_tasks > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                        {row.overdue_tasks}
                      </span>
                    ) : (
                      <span className="text-ink-300">0</span>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
