import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Users,
  ListChecks,
  Clock,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Flame,
  Search,
} from "lucide-react";
import StatCard from "../../components/StatCard";
import DistributionBars from "../../components/dashboard/DistributionBars";
import EmployeeWorkloadTable from "../../components/dashboard/EmployeeWorkloadTable";
import DashboardTaskTable from "../../components/dashboard/DashboardTaskTable";
import TaskDetailModal from "../../components/tasks/TaskDetailModal";
import { getOwnerDashboard } from "../../services/dashboardService";
import { listEmployees } from "../../services/employeeService";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: "To do", value: "TODO" },
  { label: "In progress", value: "IN_PROGRESS" },
  { label: "Blocked", value: "BLOCKED" },
  { label: "Completed", value: "COMPLETED" },
];

const PRIORITY_OPTIONS = [
  { label: "All priorities", value: "" },
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
  { label: "Critical", value: "CRITICAL" },
];

const STATUS_BAR_STYLE = {
  TODO: { dotClass: "bg-ink-300", barClass: "bg-ink-300" },
  IN_PROGRESS: { dotClass: "bg-blue-500", barClass: "bg-blue-500" },
  BLOCKED: { dotClass: "bg-amber-500", barClass: "bg-amber-500" },
  COMPLETED: { dotClass: "bg-green-500", barClass: "bg-green-500" },
};

const STATUS_BAR_LABEL = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
};

const PRIORITY_BAR_STYLE = {
  LOW: { dotClass: "bg-green-500", barClass: "bg-green-500" },
  MEDIUM: { dotClass: "bg-yellow-500", barClass: "bg-yellow-500" },
  HIGH: { dotClass: "bg-orange-500", barClass: "bg-orange-500" },
  CRITICAL: { dotClass: "bg-red-500", barClass: "bg-red-500" },
};

const PRIORITY_BAR_LABEL = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export default function OwnerDashboard() {
  const location = useLocation();
  const searchTerm = new URLSearchParams(location.search).get("q") || "";

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [employees, setEmployees] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [deadlineFrom, setDeadlineFrom] = useState("");
  const [deadlineTo, setDeadlineTo] = useState("");

  const [detailId, setDetailId] = useState(null);

  // Load employees for the filter dropdown once.
  useEffect(() => {
    listEmployees({ isActive: true })
      .then(setEmployees)
      .catch(() => {}); // non-critical
  }, []);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const result = await getOwnerDashboard({
        search: searchTerm || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        assignedToId: employeeFilter || undefined,
        deadlineFrom: deadlineFrom || undefined,
        deadlineTo: deadlineTo || undefined,
      });
      setData(result);
    } catch {
      setLoadError("Unable to load the dashboard right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, statusFilter, priorityFilter, employeeFilter, deadlineFrom, deadlineTo]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const hasFilters = searchTerm || statusFilter || priorityFilter || employeeFilter || deadlineFrom || deadlineTo;

  function clearFilters() {
    setStatusFilter("");
    setPriorityFilter("");
    setEmployeeFilter("");
    setDeadlineFrom("");
    setDeadlineTo("");
  }

  const selectCls =
    "rounded-md border border-ink-100 bg-white px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none";

  if (loadError) {
    return (
      <div className="rounded-lg border border-red-100 bg-red-50 p-6 text-center">
        <p className="text-sm text-red-700">{loadError}</p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-ink-900">Owner Dashboard</h2>
        <p className="mt-1 text-sm text-ink-500">
          Organization-wide view of employees, tasks, and productivity.
        </p>
      </div>

      {/* Summary cards — Part B */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total employees"
          value={isLoading ? "…" : summary?.total_employees ?? 0}
          icon={Users}
          accent="brand"
        />
        <StatCard
          label="Total tasks"
          value={isLoading ? "…" : summary?.total_tasks ?? 0}
          icon={ListChecks}
          accent="brand"
        />
        <StatCard
          label="Pending"
          value={isLoading ? "…" : summary?.pending_tasks ?? 0}
          icon={Clock}
          accent="brand"
        />
        <StatCard
          label="In progress"
          value={isLoading ? "…" : summary?.in_progress_tasks ?? 0}
          icon={Loader2}
          accent="brand"
        />
        <StatCard
          label="Completed"
          value={isLoading ? "…" : summary?.completed_tasks ?? 0}
          icon={CheckCircle2}
          accent="completed"
        />
        <StatCard
          label="Overdue"
          value={isLoading ? "…" : summary?.overdue_tasks ?? 0}
          icon={AlertTriangle}
          accent="overdue"
        />
        <StatCard
          label="Blocked"
          value={isLoading ? "…" : summary?.blocked_tasks ?? 0}
          icon={Ban}
          accent="blocked"
        />
        <StatCard
          label="High priority"
          value={isLoading ? "…" : summary?.high_priority_tasks ?? 0}
          icon={Flame}
          accent="overdue"
        />
      </div>

      {/* Status & Priority overview — Parts C, D */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DistributionBars
          title="Task Status Overview"
          items={
            data
              ? data.status_distribution.map((row) => ({
                  label: STATUS_BAR_LABEL[row.status] ?? row.status,
                  count: row.count,
                  percentage: row.percentage,
                  ...STATUS_BAR_STYLE[row.status],
                }))
              : []
          }
        />
        <DistributionBars
          title="Priority Overview"
          items={
            data
              ? data.priority_distribution.map((row) => ({
                  label: PRIORITY_BAR_LABEL[row.priority] ?? row.priority,
                  count: row.count,
                  percentage: row.percentage,
                  ...PRIORITY_BAR_STYLE[row.priority],
                }))
              : []
          }
        />
      </div>

      {/* Employee workload — Part E */}
      <EmployeeWorkloadTable workload={data?.employee_workload ?? []} isLoading={isLoading} />

      {/* Filters — Part I. Narrow Recent/Overdue/Blocked below and the workload table above. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-ink-400">
          <Search size={14} />
          Filter dashboard
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectCls}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className={selectCls}>
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)} className={selectCls}>
          <option value="">All employees</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.name}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-sm text-ink-500">
          Deadline
          <input
            type="date"
            value={deadlineFrom}
            onChange={(e) => setDeadlineFrom(e.target.value)}
            className={selectCls}
          />
          <span className="text-ink-300">–</span>
          <input
            type="date"
            value={deadlineTo}
            onChange={(e) => setDeadlineTo(e.target.value)}
            className={selectCls}
          />
        </label>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm text-ink-500 hover:text-ink-900 underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Recent tasks — Part F (filterable) */}
      <DashboardTaskTable
        title="Recent Tasks"
        description={hasFilters ? "Matching your filters, most recently updated first." : "Most recently updated tasks across the organization."}
        tasks={data?.recent_tasks ?? []}
        isLoading={isLoading}
        emptyMessage="No tasks match the current filters."
        onView={setDetailId}
      />

      {/* Overdue tasks — Part G */}
      <DashboardTaskTable
        title="Overdue Tasks"
        description="Deadline has passed and the task isn't completed yet."
        tasks={data?.overdue_tasks ?? []}
        isLoading={isLoading}
        emptyMessage="No overdue tasks — nice work."
        onView={setDetailId}
      />

      {/* Blocked tasks — Part H */}
      <DashboardTaskTable
        title="Blocked Tasks"
        description="Currently marked BLOCKED, with the latest reported reason."
        tasks={data?.blocked_tasks ?? []}
        isLoading={isLoading}
        emptyMessage="No blocked tasks right now."
        showBlockerReason
        onView={setDetailId}
      />

      {detailId !== null && (
        <TaskDetailModal
          taskId={detailId}
          onClose={() => setDetailId(null)}
          onTaskUpdated={() => fetchDashboard()}
        />
      )}
    </div>
  );
}
