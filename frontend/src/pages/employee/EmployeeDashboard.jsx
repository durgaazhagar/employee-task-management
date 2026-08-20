import { ListChecks, Clock, CheckCircle2, AlertOctagon } from "lucide-react";
import StatCard from "../../components/StatCard";
import PlaceholderPage from "../../components/PlaceholderPage";

/**
 * Employee dashboard shell. Stat values are hardcoded placeholders (—)
 * until the tasks API exists in a later step.
 */
export default function EmployeeDashboard() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Assigned tasks" value="—" icon={ListChecks} accent="brand" />
        <StatCard label="Due this week" value="—" icon={Clock} accent="brand" />
        <StatCard label="Blocked" value="—" icon={AlertOctagon} accent="blocked" />
        <StatCard label="Completed" value="—" icon={CheckCircle2} accent="completed" />
      </div>

      <PlaceholderPage
        title="My tasks"
        description="Your assigned tasks, progress bars, and status controls will appear here once the task management API is connected."
      />
    </div>
  );
}
