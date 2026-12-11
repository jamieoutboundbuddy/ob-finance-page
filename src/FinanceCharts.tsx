/**
 * Finance page charts. Jamie, 7 Dec 2026: "add some basic charts a cfo/acquirer would want to see".
 * Six charts from the same daily snapshot as the tables (src/types.ts), nothing new is fetched:
 * revenue by month, net profit by month, gross margin by month against the 50% target, cash at each month end, monthly
 * costs against the income under contract today, and revenue by client marked active / paused / ended.
 * Rules followed: one y-axis per chart, thin bars with a rounded data end, a legend whenever there is more than one
 * colour, a few direct labels (the peak and the latest month) with the rest on hover, and every figure also sits in
 * a table lower on the page. Colours are fixed per meaning (blue = the main series, red = a loss, teal = the
 * second series, grey = ended) and were run through the dataviz palette check on the white card.
 */
import React from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { C } from './shared'
import type { FinanceClient, FinanceSnapshot } from './types'
import { monthName, pct, pounds } from './FinanceParts'

const BLUE = '#2a78d6'
const TEAL = '#139c86'
const RED = '#e34948'
const GREY = '#818d98'
const GRID = '#eef2f6'
const TICK = { fontSize: 10.5, fill: C.faint }
const H = 210

const shortMonth = (m: string) => {
  const d = new Date(`${m}-01T12:00:00Z`)
  return isNaN(d.getTime()) ? m : d.toLocaleDateString('en-GB', { month: 'short' })
}
/** Axis money: £0, £10K, -£5K. */
const axisPounds = (v: number) => (v === 0 ? '£0' : `${v < 0 ? '-' : ''}£${Math.abs(v) >= 1000 ? `${Math.round(Math.abs(v) / 100) / 10}K` : Math.abs(v)}`)

/** Clean axis steps (1, 2, 2.5 or 5 times a power of ten), at most about five of them, always covering the data and zero. */
function niceTicks(values: number[], include: number[] = [0]) {
  const all = [...values, ...include].filter((v) => Number.isFinite(v))
  const lo = Math.min(...all), hi = Math.max(...all)
  const raw = (hi - lo || 1) / 5
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((st) => st >= raw) || 10 * pow
  const out: number[] = []
  for (let v = Math.floor(lo / step) * step; v < hi + step - 1e-9; v += step) out.push(Math.round(v * 1000) / 1000)
  return out
}
const ends = (t: number[]): [number, number] => [t[0], t[t.length - 1]]

function Key({ items }: { items: { label: string; colour: string; line?: boolean }[] }) {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 11, color: C.muted }}>
      {items.map((i) => (
        <span key={i.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
          <span aria-hidden style={{ width: 10, height: i.line ? 2 : 10, borderRadius: i.line ? 0 : 2, background: i.colour, flex: 'none' }} />{i.label}
        </span>
      ))}
    </div>
  )
}

function Chart({ title, sub, legend, label, height = H, wide, children }: { title: string; sub: string; legend?: React.ReactNode; label: string; height?: number; wide?: boolean; children: React.ReactElement }) {
  return (
    <div style={{ minWidth: 0, gridColumn: wide ? '1 / -1' : undefined }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: C.ink }}>{title}</div>
        {legend}
      </div>
      <div style={{ fontSize: 11.5, color: C.muted, marginTop: 1 }}>{sub}</div>
      <div style={{ width: '100%', height, marginTop: 8 }} role="img" aria-label={label}>
        <ResponsiveContainer>{children}</ResponsiveContainer>
      </div>
    </div>
  )
}

interface TipRow { label: string; value: string; colour?: string }
function TipBox({ head, rows }: { head: string; rows: TipRow[] }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.line}`, borderRadius: 8, padding: '8px 10px', fontSize: 12, color: C.ink, boxShadow: '0 4px 12px rgba(6,21,34,0.08)', minWidth: 170 }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{head}</div>
      {rows.map((r) => (
        <div key={r.label} style={{ display: 'flex', gap: 12, justifyContent: 'space-between' }}>
          <span style={{ color: C.muted }}>
            {r.colour && <span aria-hidden style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: r.colour, marginRight: 6 }} />}{r.label}
          </span>
          <strong style={{ fontWeight: 600 }}>{r.value}</strong>
        </div>
      ))}
    </div>
  )
}
/** A recharts tooltip that hands the hovered data row to `rows`. */
function tip<T>(head: (p: T) => string, rows: (p: T) => TipRow[]) {
  return function ChartTip({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) {
    if (!active || !payload?.length) return null
    const p = payload[0].payload as T
    return <TipBox head={head(p)} rows={rows(p)} />
  }
}

interface LabelProps { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown; index?: number }
/** Value labels on chosen bars or points only (the peak, the low, the latest): the rest are on hover. */
function pick(show: Set<number>, text: (v: number) => string, place: 'above' | 'auto' = 'auto') {
  return function PickLabel({ x, y, width, height, value, index }: LabelProps): React.JSX.Element {
    if (index == null || !show.has(index) || value == null || x == null || y == null) return <g />
    const v = Number(value)
    const cx = Number(x) + (width != null ? Number(width) / 2 : 0)
    // A bar below zero: label above the zero line (the higher edge of the bar), clear of the month names. A point: under it.
    const top = height != null ? Math.min(Number(y), Number(y) + Number(height)) : Number(y)
    const yy = place === 'above' || v >= 0 ? Number(y) - 6 : height != null ? top - 6 : Number(y) + 15
    return <text x={cx} y={yy} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={C.ink} stroke="#fff" strokeWidth={3} paintOrder="stroke">{text(v)}</text>
  }
}
/** Which points to label: the highest and the last, plus the lowest when it is not beside either (labels must not touch). */
function notable(values: number[]) {
  if (!values.length) return new Set<number>()
  const last = values.length - 1
  const hi = values.indexOf(Math.max(...values))
  const lo = values.indexOf(Math.min(...values))
  const out = new Set([last])
  if (Math.abs(hi - last) > 1) out.add(hi)
  if (Math.abs(lo - last) > 1 && Math.abs(lo - hi) > 1) out.add(lo)
  return out
}

const STATUS_COLOUR: Record<FinanceClient['status'], string> = { active: BLUE, paused: TEAL, ended: GREY }
const STATUS_WORD: Record<FinanceClient['status'], string> = { active: 'Active', paused: 'Paused', ended: 'Ended' }

export function FinanceCharts({ s }: { s: FinanceSnapshot }) {
  const months = (s.pnl_months || []).filter((m) => m.complete).map((m) => ({
    ...m, short: shortMonth(m.month), long: monthName(m.month),
    margin: m.revenue > 0 ? Math.round((1000 * m.gross_profit) / m.revenue) / 10 : null as number | null,
  }))
  if (!months.length) return null
  const span = `${months[0].long} to ${months[months.length - 1].long}`
  const revMarks = notable(months.map((m) => m.revenue))
  const profitMarks = notable(months.map((m) => m.net_profit))
  const marginRows = months.filter((m) => m.margin != null)
  const marginMarks = notable(marginRows.map((m) => m.margin as number))
  const costs = s.costs.months.map((m) => ({ ...m, short: shortMonth(String(m.month)), long: monthName(String(m.month)) }))
  const contracted = s.breakeven.contracted
  const clients = (s.clients_12m || []).map((c) => ({ ...c, tipLabel: `${pounds(c.revenue)} · ${pct(c.share_pct)}` }))
  const statuses = (['active', 'paused', 'ended'] as const).filter((k) => clients.some((c) => c.status === k))
  // Cash: Xero's bank balances at each month end, then today as the last point.
  const cash = [
    ...(s.cash_months || []).map((m) => ({ short: shortMonth(m.month), long: `End of ${monthName(m.month)}`, cash: m.cash })),
    ...((s.cash_months || []).length ? [{ short: 'Today', long: `Today, ${new Date(`${s.as_of}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`, cash: s.cash.total }] : []),
  ]
  const cashMarks = notable(cash.map((m) => m.cash))
  const cashTicks = niceTicks(cash.map((m) => m.cash))
  const revTicks = niceTicks(months.map((m) => m.revenue))
  const profitTicks = niceTicks(months.map((m) => m.net_profit))
  const marginTicks = niceTicks(marginRows.map((m) => m.margin as number), [0, 50])
  const costTicks = niceTicks([...costs.map((m) => m.total), contracted])
  const clientTicks = niceTicks(clients.map((c) => c.revenue))
  const perMonth = (s.clients_months || []).map((m) => ({ ...m, count: m.clients.length, short: shortMonth(m.month), long: monthName(m.month) }))
  const most = Math.max(1, ...perMonth.map((m) => m.count))
  const countStep = Math.ceil(most / 4)
  const countTicks = Array.from({ length: Math.ceil(most / countStep) + 1 }, (_, n) => n * countStep)
  const grid = <CartesianGrid stroke={GRID} vertical={false} />
  const x = <XAxis dataKey="short" tick={TICK} tickLine={false} axisLine={{ stroke: C.line }} interval={0} />
  // Phone width: twelve month names do not fit side by side, so the year charts show the first letter (D J F ...).
  const narrow = typeof window !== 'undefined' && window.innerWidth < 480
  const xYear = <XAxis dataKey="short" tick={TICK} tickLine={false} axisLine={{ stroke: C.line }} interval={0}
    tickFormatter={(v: string) => (!narrow ? v : v === 'Today' ? 'Now' : v.charAt(0))} />

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: '28px 36px' }}>
      <Chart title="Revenue by month" sub={`${span}, before VAT`}
        label={`Revenue by month: ${months.map((m) => `${m.long} ${pounds(m.revenue)}`).join('; ')}`}>
        <BarChart data={months} margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
          {grid}{xYear}
          <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisPounds} width={44} ticks={revTicks} domain={ends(revTicks)} />
          <Tooltip cursor={{ fill: GRID }} content={tip<typeof months[number]>((p) => p.long, (p) => [{ label: 'Revenue', value: pounds(p.revenue), colour: BLUE }])} />
          <Bar dataKey="revenue" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            <LabelList dataKey="revenue" content={pick(revMarks, axisPounds, 'above')} />
          </Bar>
        </BarChart>
      </Chart>

      <Chart title="Net profit by month" sub="Before corporation tax, no director salary in the costs"
        legend={<Key items={[{ label: 'Profit', colour: BLUE }, { label: 'Loss', colour: RED }]} />}
        label={`Net profit by month: ${months.map((m) => `${m.long} ${pounds(m.net_profit)}`).join('; ')}`}>
        <BarChart data={months} margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
          {grid}{xYear}
          <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisPounds} width={44} ticks={profitTicks} domain={ends(profitTicks)} />
          <ReferenceLine y={0} stroke={C.faint} />
          <Tooltip cursor={{ fill: GRID }} content={tip<typeof months[number]>((p) => p.long, (p) => [
            { label: p.net_profit < 0 ? 'Net loss' : 'Net profit', value: pounds(p.net_profit), colour: p.net_profit < 0 ? RED : BLUE },
            { label: 'Revenue', value: pounds(p.revenue) }])} />
          <Bar dataKey="net_profit" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            {months.map((m) => <Cell key={m.month} fill={m.net_profit < 0 ? RED : BLUE} />)}
            <LabelList dataKey="net_profit" content={pick(profitMarks, axisPounds)} />
          </Bar>
        </BarChart>
      </Chart>

      <Chart title="Gross margin by month" sub="Gross profit as a share of revenue"
        legend={<Key items={[{ label: 'Gross margin', colour: BLUE, line: true }, { label: 'Target 50%', colour: C.ink, line: true }]} />}
        label={`Gross margin by month against a 50% target: ${marginRows.map((m) => `${m.long} ${pct(m.margin)}`).join('; ')}`}>
        <LineChart data={marginRows} margin={{ top: 18, right: 14, bottom: 0, left: 0 }}>
          {grid}{xYear}
          <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} width={44} ticks={marginTicks} domain={ends(marginTicks)} />
          <ReferenceLine y={0} stroke={C.faint} />
          <ReferenceLine y={50} stroke={C.ink} strokeWidth={1} />
          <Tooltip cursor={{ stroke: C.line }} content={tip<typeof months[number]>((p) => p.long, (p) => [
            { label: 'Gross margin', value: pct(p.margin), colour: BLUE }, { label: 'Target', value: '50%' },
            { label: 'Gross profit', value: pounds(p.gross_profit) }, { label: 'Revenue', value: pounds(p.revenue) }])} />
          <Line dataKey="margin" stroke={BLUE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" isAnimationActive={false}
            dot={{ r: 4, fill: BLUE, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 5, fill: BLUE, stroke: '#fff', strokeWidth: 2 }}>
            <LabelList dataKey="margin" content={pick(marginMarks, (v) => pct(v))} />
          </Line>
        </LineChart>
      </Chart>

      {cash.length > 1 && (
        <Chart title="Cash at month end" sub="Bank balances in Xero, all accounts, tax pot included"
          label={`Cash at each month end: ${cash.map((m) => `${m.long} ${pounds(m.cash)}`).join('; ')}`}>
          <LineChart data={cash} margin={{ top: 18, right: 20, bottom: 0, left: 0 }}>
            {grid}{xYear}
            <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisPounds} width={44} ticks={cashTicks} domain={ends(cashTicks)} />
            <Tooltip cursor={{ stroke: C.line }} content={tip<typeof cash[number]>((p) => p.long, (p) => [{ label: 'Cash', value: pounds(p.cash), colour: BLUE }])} />
            <Line dataKey="cash" stroke={BLUE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" isAnimationActive={false}
              dot={{ r: 4, fill: BLUE, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 5, fill: BLUE, stroke: '#fff', strokeWidth: 2 }}>
              <LabelList dataKey="cash" content={pick(cashMarks, axisPounds, 'above')} />
            </Line>
          </LineChart>
        </Chart>
      )}

      {costs.length > 0 && (
        <Chart title="Monthly costs against contracted income" sub={`Income under contract today is ${pounds(contracted)} a month`}
          legend={<Key items={[{ label: 'Team', colour: BLUE }, { label: 'Tools and other', colour: TEAL }, { label: 'Contracted income', colour: C.ink, line: true }]} />}
          label={`Monthly costs against ${pounds(contracted)} of contracted income: ${costs.map((m) => `${m.long} ${pounds(m.total)}`).join('; ')}`}>
          <BarChart data={costs} margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
            {grid}{x}
            <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisPounds} width={44} ticks={costTicks} domain={ends(costTicks)} />
            <Tooltip cursor={{ fill: GRID }} content={tip<typeof costs[number]>((p) => p.long, (p) => [
              { label: 'Team', value: pounds(p.team), colour: BLUE }, { label: 'Tools and other', value: pounds(p.tools), colour: TEAL },
              { label: 'Total costs', value: pounds(p.total) }, { label: 'Contracted income', value: pounds(contracted) }])} />
            <Bar dataKey="team" stackId="c" fill={BLUE} stroke="#fff" strokeWidth={2} maxBarSize={24} isAnimationActive={false} />
            <Bar dataKey="tools" stackId="c" fill={TEAL} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
              <LabelList dataKey="total" content={pick(new Set([costs.length - 1]), axisPounds, 'above')} />
            </Bar>
            <ReferenceLine y={contracted} stroke={C.ink} strokeWidth={1.5} />
          </BarChart>
        </Chart>
      )}

      {perMonth.length > 0 && (
        <Chart title="Clients billed by month" sub={`${s.active_clients ?? 0} active today`}
          label={`Clients billed by month: ${perMonth.map((m) => `${m.long} ${m.count}`).join('; ')}`}>
          <BarChart data={perMonth} margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
            {grid}{xYear}
            <YAxis tick={TICK} tickLine={false} axisLine={false} width={44} allowDecimals={false} ticks={countTicks} domain={ends(countTicks)} />
            <Tooltip cursor={{ fill: GRID }} content={tip<typeof perMonth[number]>((p) => p.long, (p) => p.clients.length
              ? p.clients.map((c) => ({ label: c.client, value: pounds(c.revenue) })) : [{ label: 'Nobody billed', value: '' }])} />
            <Bar dataKey="count" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
              <LabelList dataKey="count" content={pick(new Set(perMonth.map((_, n) => n)), String, 'above')} />
            </Bar>
          </BarChart>
        </Chart>
      )}

      {clients.length > 0 && (
        <Chart wide title="Revenue by client" sub={`${span}. Colour shows whether they are a client today`} height={clients.length * 26 + 28}
          legend={<Key items={statuses.map((k) => ({ label: STATUS_WORD[k], colour: STATUS_COLOUR[k] }))} />}
          label={`Revenue by client: ${clients.map((c) => `${c.client} ${pounds(c.revenue)}, ${pct(c.share_pct)}, ${STATUS_WORD[c.status]}`).join('; ')}`}>
          <BarChart data={clients} layout="vertical" margin={{ top: 0, right: 92, bottom: 0, left: 0 }} barCategoryGap={6}>
            <CartesianGrid stroke={GRID} horizontal={false} />
            <XAxis type="number" tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisPounds} ticks={clientTicks} domain={ends(clientTicks)} />
            <YAxis type="category" dataKey="client" tick={{ fontSize: 11.5, fill: C.ink }} tickLine={false} axisLine={{ stroke: C.line }} width={132} interval={0} />
            <Tooltip cursor={{ fill: GRID }} content={tip<typeof clients[number]>((p) => p.client, (p) => [
              { label: 'Revenue', value: pounds(p.revenue), colour: STATUS_COLOUR[p.status] }, { label: 'Share of revenue', value: pct(p.share_pct) },
              { label: 'Status', value: STATUS_WORD[p.status] }])} />
            <Bar dataKey="revenue" radius={[0, 4, 4, 0]} maxBarSize={16} isAnimationActive={false}>
              {clients.map((c) => <Cell key={c.client} fill={STATUS_COLOUR[c.status] || GREY} />)}
              <LabelList dataKey="tipLabel" position="right" style={{ fontSize: 11, fill: C.muted }} />
            </Bar>
          </BarChart>
        </Chart>
      )}
    </div>
  )
}
