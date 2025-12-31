type MetricCardProps = {
  label: string;
  value: string;
  accent?: "success" | "warning" | "danger" | "info";
};

const COLORS: Record<NonNullable<MetricCardProps["accent"]>, string> = {
  success: "from-green-400 to-emerald-500",
  warning: "from-amber-400 to-orange-500",
  danger: "from-rose-500 to-red-600",
  info: "from-brand to-brand-dark",
};

export function MetricCard({ label, value, accent = "info" }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-lg shadow-black/40">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p
        className={`mt-2 text-2xl font-semibold bg-gradient-to-r bg-clip-text text-transparent ${COLORS[accent]}`}
      >
        {value}
      </p>
    </div>
  );
}

