export default function StatCard({ label, value, icon: Icon, accent = "brand" }) {
  const accentClasses = {
    brand: "bg-brand-50 text-brand-600",
    completed: "bg-green-50 text-green-700",
    overdue: "bg-red-50 text-red-700",
    blocked: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-lg border border-ink-100 bg-white p-5 flex items-start justify-between">
      <div>
        <p className="text-sm text-ink-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-ink-900">{value}</p>
      </div>
      {Icon && (
        <div className={`h-10 w-10 rounded-md flex items-center justify-center ${accentClasses[accent]}`}>
          <Icon size={18} />
        </div>
      )}
    </div>
  );
}
