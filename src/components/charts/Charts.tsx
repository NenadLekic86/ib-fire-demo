// Thin presentational wrappers around Recharts. Data comes from src/lib/analytics.ts.
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie } from 'recharts'
import { formatInt } from '@/lib/format'

export const PALETTE = ['#235b8e', '#4f86bd', '#8fb3d9', '#142c4c', '#c2d5ea', '#64748b', '#94a3b8', '#cbd5e1']
const axis = { fontSize: 11, fill: '#64748b' }
const tooltipStyle = { fontSize: 12, borderRadius: 6, border: '1px solid #e2e8f0' }

type Datum = { name?: string; label?: string; value: number }

export function TimeLine({ data, height = 220 }: { data: { label: string; value: number }[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={`Grafikon poseta: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f6" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatInt(Number(v)), 'Posete']} />
          <Line isAnimationActive={false} type="monotone" dataKey="value" stroke="#235b8e" strokeWidth={2} dot={{ r: 2.5 }} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function VBars({ data, height = 220, valueLabel = 'Broj' }: { data: Datum[]; height?: number; valueLabel?: string }) {
  return (
    <div style={{ height }} role="img" aria-label={data.map((d) => `${d.name ?? d.label}: ${d.value}`).join(', ')}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f6" vertical={false} />
          <XAxis dataKey={data[0]?.label !== undefined ? 'label' : 'name'} tick={axis} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} interval={0} />
          <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f1f5f9' }} formatter={(v) => [formatInt(Number(v)), valueLabel]} />
          <Bar isAnimationActive={false} dataKey="value" fill="#235b8e" radius={[3, 3, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Horizontal bars with full category labels — best for long Serbian answer texts. */
export function HBars({ data, max = 8, valueSuffix = '' }: { data: Datum[]; max?: number; valueSuffix?: string }) {
  const rows = data.slice(0, max)
  const top = Math.max(1, ...rows.map((d) => d.value))
  if (!rows.length) return <p className="py-6 text-center text-sm text-slate-400">Nema podataka za izabrane filtere.</p>
  return (
    <ul className="space-y-2.5">
      {rows.map((d) => (
        <li key={d.name ?? d.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="min-w-0 truncate text-slate-700" title={d.name ?? d.label}>{d.name ?? d.label}</span>
            <span className="shrink-0 font-semibold text-slate-900 tabular">{formatInt(d.value)}{valueSuffix}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-brand-600" style={{ width: `${(d.value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Donut({ data, height = 200, centerLabel }: { data: Datum[]; height?: number; centerLabel?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <div className="@container">
    <div className="flex flex-col items-center gap-4 @md:flex-row">
      <div style={{ height, width: height }} className="relative shrink-0" role="img" aria-label={data.map((d) => `${d.name}: ${d.value}`).join(', ')}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="95%" paddingAngle={1} stroke="none" isAnimationActive={false}>
              {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold tabular">{formatInt(total)}</span>
          {centerLabel && <span className="text-[11px] text-slate-500">{centerLabel}</span>}
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5 text-xs">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="min-w-0 flex-1 truncate text-slate-700" title={d.name}>{d.name}</span>
            <span className="font-semibold tabular">{d.value}</span>
            <span className="w-10 text-right text-slate-400 tabular">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
    </div>
  )
}
