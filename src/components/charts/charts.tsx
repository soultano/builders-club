"use client";
/**
 * Chart wrappers (Recharts). Grayscale palette from CSS tokens. Components
 * receive ready-made series from the analytics layer — they never compute
 * financial metrics themselves.
 */
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const CHART_COLORS = ["var(--bc-chart-1)", "var(--bc-chart-2)", "var(--bc-chart-3)", "var(--bc-chart-4)", "var(--bc-chart-5)"];

const fmt = (v: unknown) => (typeof v === "number" ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v) : String(v ?? ""));

type Series = { key: string; label: string };

export function TimeSeriesChart({ data, xKey, series, height = 260, kind = "line" }: { data: Record<string, unknown>[]; xKey: string; series: Series[]; height?: number; kind?: "line" | "area" | "bar" }) {
  if (!data.length) return <div className="flex items-center justify-center text-sm text-muted" style={{ height }}>No data</div>;
  const common = (
    <>
      <CartesianGrid stroke="var(--bc-line)" strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--bc-muted)" }} tickLine={false} axisLine={{ stroke: "var(--bc-line)" }} minTickGap={16} />
      <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: "var(--bc-muted)" }} tickLine={false} axisLine={false} width={48} />
      <Tooltip formatter={(v) => fmt(v)} contentStyle={{ fontSize: 12, borderColor: "var(--bc-line)", background: "var(--bc-surface)", color: "var(--bc-fg)" }} />
      {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
    </>
  );
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {kind === "bar" ? (
          <BarChart data={data}>
            {common}
            {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
          </BarChart>
        ) : kind === "area" ? (
          <AreaChart data={data}>
            {common}
            {series.map((s, i) => <Area key={s.key} dataKey={s.key} name={s.label} stroke={CHART_COLORS[i % CHART_COLORS.length]} fill={CHART_COLORS[i % CHART_COLORS.length]} fillOpacity={0.12} type="monotone" />)}
          </AreaChart>
        ) : (
          <LineChart data={data}>
            {common}
            {series.map((s, i) => <Line key={s.key} dataKey={s.key} name={s.label} stroke={CHART_COLORS[i % CHART_COLORS.length]} dot={false} strokeWidth={2} type="monotone" />)}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 240 }: { data: { name: string; value: number }[]; height?: number }) {
  if (!data.length) return <div className="flex items-center justify-center text-sm text-muted" style={{ height }}>No data</div>;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" stroke="var(--bc-bg)">
            {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
          </Pie>
          <Tooltip formatter={(v) => fmt(v)} contentStyle={{ fontSize: 12, borderColor: "var(--bc-line)", background: "var(--bc-surface)", color: "var(--bc-fg)" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
