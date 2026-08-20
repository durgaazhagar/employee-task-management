import { Construction } from "lucide-react";

export default function PlaceholderPage({ title, description }) {
  return (
    <div className="h-full min-h-[60vh] flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-ink-100 bg-white px-6 py-16">
      <div className="h-12 w-12 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
        <Construction size={22} />
      </div>
      <h2 className="text-base font-semibold text-ink-900">{title}</h2>
      <p className="mt-1 text-sm text-ink-500 max-w-sm">
        {description || "This screen is scaffolded and will be built in an upcoming step."}
      </p>
    </div>
  );
}
