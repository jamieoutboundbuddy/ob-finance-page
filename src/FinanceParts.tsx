/**
 * Finance page parts: tiles and the tables under them. All figures come from one snapshot (src/types.ts, saved
 * daily by the private job jobs/finance_snapshot.py). Ported from the dashboard page on 7 Dec 2026.
 * Page rules (Jamie): plain words, explanations on hover not on the page, status badges in one lined-up column.
 */
import React from 'react'
import { C, Empty, Pill, card, fmtDate } from './shared'
import type { FinanceClient, FinanceSnapshot, FinanceTaxItem, NamedAmount } from './types'

/** Whole pounds for tiles, pence in tables. A minus shows as "-£1,234". */
export function pounds(n: number | null | undefined, pence = false) {
  if (n == null || Number.isNaN(Number(n))) return 'none'
  const v = Number(n)
  const s = Math.abs(v).toLocaleString('en-GB', pence ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })
  return `${v < 0 ? '-' : ''}£${s}`
}
function foreign(n: number, cur: string) {
  const sym = cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : `${cur} `
  return `${sym}${Number(n).toLocaleString('en-GB', { maximumFractionDigits: 2 })}`
}
const day = (iso: string | null | undefined, withYear = false) => (iso ? fmtDate(iso, withYear) : 'No date')
export function monthName(m: string | null | undefined) {
  if (!m) return ''
  const d = new Date(`${m}-01T12:00:00Z`)
  return isNaN(d.getTime()) ? m : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

/** "39.5%" -> "40%"; one decimal under 10 so a small share does not read as 0. */
export function pct(n: number | null | undefined) {
  if (n == null || Number.isNaN(Number(n))) return ''
  const v = Number(n)
  return `${Math.abs(v) < 10 ? Math.round(v * 10) / 10 : Math.round(v)}%`
}
/** A money figure that goes red below zero. */
const signed = (n: number) => <span style={{ color: n < 0 ? C.red : undefined }}>{pounds(n)}</span>

const HEAD: React.CSSProperties = { fontSize: 10.5, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: C.faint }

export function Tile({ title, value, sub, hint, tone }: { title: string; value: React.ReactNode; sub: React.ReactNode; hint?: string; tone?: 'red' | 'green' }) {
  return (
    <div style={{ ...card, padding: '12px 14px', cursor: hint ? 'help' : undefined }} title={hint}>
      <div style={HEAD}>{title}</div>
      <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2, color: tone === 'red' ? C.red : tone === 'green' ? C.green : C.ink }}>{value}</div>
      <div style={{ fontSize: 11.5, color: C.muted }}>{sub}</div>
    </div>
  )
}

interface Col { head: string; width: string; right?: boolean }
/** One bordered table: a header row, data rows, optional footer rows in bold. Scrolls sideways on a phone. */
export function Table({ cols, rows, foot, minWidth = 520 }: { cols: Col[]; rows: { key: string; cells: React.ReactNode[]; title?: string }[]; foot?: { key: string; cells: React.ReactNode[]; title?: string }[]; minWidth?: number }) {
  const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: cols.map((c) => c.width).join(' '), columnGap: 12, alignItems: 'center' }
  const cell = (c: Col): React.CSSProperties => ({ textAlign: c.right ? 'right' : 'left', minWidth: 0 })
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ minWidth, border: `1px solid ${C.line}`, borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ ...grid, padding: '6px 12px', background: C.paper, borderBottom: `1px solid ${C.line}` }}>
          {cols.map((c) => <span key={c.head} style={{ ...HEAD, ...cell(c) }}>{c.head}</span>)}
        </div>
        {rows.map((r, n) => (
          <div key={r.key} title={r.title} style={{ ...grid, padding: '8px 12px', borderTop: n ? `1px solid ${C.line}` : 0, fontSize: 12.5, cursor: r.title ? 'help' : undefined }}>
            {r.cells.map((v, i) => <span key={cols[i].head} style={cell(cols[i])}>{v}</span>)}
          </div>
        ))}
        {(foot || []).map((r) => (
          <div key={r.key} title={r.title} style={{ ...grid, padding: '8px 12px', borderTop: `1px solid ${C.line}`, background: C.paper, fontSize: 12.5, fontWeight: 600, cursor: r.title ? 'help' : undefined }}>
            {r.cells.map((v, i) => <span key={cols[i].head} style={cell(cols[i])}>{v}</span>)}
          </div>
        ))}
      </div>
    </div>
  )
}
export const name = (s: React.ReactNode) => <span style={{ fontWeight: 600 }}>{s}</span>

/** Revenue, cost of sales, overheads and net profit: the last 12 complete months, their total, then this month so far. */
export function PnlTable({ s }: { s: FinanceSnapshot }) {
  const all = s.pnl_months || []
  const done = all.filter((m) => m.complete)
  const now = all.filter((m) => !m.complete)
  if (!done.length) return <Empty>No monthly revenue in the snapshot yet. It fills in after the next daily run.</Empty>
  const sum = (k: 'revenue' | 'cost_of_sales' | 'gross_profit' | 'overheads' | 'net_profit') => done.reduce((a, m) => a + m[k], 0)
  const soft = (v: React.ReactNode) => <span style={{ fontWeight: 400, color: C.muted }}>{v}</span>
  return (
    <Table minWidth={680}
      cols={[{ head: 'Month', width: 'minmax(110px, 1fr)' }, { head: 'Revenue', width: '100px', right: true }, { head: 'Cost of sales', width: '120px', right: true },
        { head: 'Gross profit', width: '100px', right: true }, { head: 'Overheads', width: '100px', right: true }, { head: 'Net profit', width: '100px', right: true }]}
      rows={done.map((m) => ({
        key: m.month,
        cells: [name(monthName(m.month)), pounds(m.revenue), pounds(m.cost_of_sales), signed(m.gross_profit), pounds(m.overheads), signed(m.net_profit)],
      }))}
      foot={[
        { key: 'total', title: 'The 12 complete months added up. This month so far is not in the total.',
          cells: ['Last 12 months', pounds(sum('revenue')), pounds(sum('cost_of_sales')), signed(sum('gross_profit')), pounds(sum('overheads')), signed(sum('net_profit'))] },
        ...now.map((m) => ({
          key: m.month, title: 'The month we are in, to the date of this snapshot. Costs and invoices are still coming in.',
          cells: [soft(`${monthName(m.month)} so far`), soft(pounds(m.revenue)), soft(pounds(m.cost_of_sales)), soft(pounds(m.gross_profit)), soft(pounds(m.overheads)), soft(pounds(m.net_profit))],
        })),
      ]} />
  )
}

type Mark = 'good' | 'okay' | 'poor'
const MARK_PILL: Record<Mark, React.ReactNode> = {
  good: <Pill tone="green">On target</Pill>, okay: <Pill tone="amber">Close</Pill>, poor: <Pill tone="red">Off target</Pill>,
}
/** Higher is better: on target at or above `good`, close at or above `okay`, off target under that. */
const up = (v: number, good: number, okay: number): Mark => (v >= good ? 'good' : v >= okay ? 'okay' : 'poor')
/** Lower is better: on target at or under `good`, close at or under `okay`, off target over that. */
const down = (v: number, good: number, okay: number): Mark => (v <= good ? 'good' : v <= okay ? 'okay' : 'poor')

/**
 * Our figures against agency targets (Jamie, 7 Dec 2026: "a small little avg + if we're green or red on them", then
 * "use clearer language, very clear, standardised language"). So: standard finance names for each metric, one Target
 * column always written "X or more" / "X or less", and the Target is exactly where the green badge starts.
 * Targets are fixed text from published surveys and guides, checked 6 Dec 2026: BenchPress 2025 (UK agencies: 50%
 * gross margin recommended, 39% average for agencies over £1m), Promethean Research 2025 (about 13% net for digital
 * agencies), Vendasta / Mercury / Swydo guides (15 to 25% net under 10 people, overheads 20 to 30%), Parakeeto and
 * Promethean (largest client under 20%). Cash reserves has no survey figure: 2 to 3 months of costs is the common rule
 * of thumb. Update the text here when a newer survey is out.
 */
export function CompareTable({ s }: { s: FinanceSnapshot }) {
  const y = s.ttm
  if (!y) return <Empty>No benchmarks yet. They fill in after the next daily run.</Empty>
  const done = (s.pnl_months || []).filter((m) => m.complete)
  const add = (ms: typeof done, k: 'revenue' | 'gross_profit' | 'overheads') => ms.reduce((a, m) => a + m[k], 0)
  const share = (part: number, whole: number) => (whole > 0 ? (100 * part) / whole : null)
  const last3 = done.slice(-3)
  const recent = last3.length === 3 ? share(add(last3, 'gross_profit'), add(last3, 'revenue')) : null
  const overheads = share(add(done, 'overheads'), add(done, 'revenue'))
  const months = s.breakeven.needed > 0 ? s.cash.total / s.breakeven.needed : null
  const YEAR = 'Last 12 months'
  const rows: { label: string; period: string; us: string; target: string; mark: Mark; why: string }[] = []
  if (y.gross_margin_pct != null) rows.push({
    label: 'Gross margin', period: YEAR, us: pct(y.gross_margin_pct), target: '50% or more', mark: up(y.gross_margin_pct, 50, 39),
    why: 'Gross profit as a share of revenue: what is left after cost of sales (the delivery team and client tools). On target is 50% or more, the level agencies are advised to hold. Close is 39% to 50%: 39% was the 2025 average for UK agencies over £1m (BenchPress). Off target is under 39%.',
  })
  if (recent != null) rows.push({
    label: 'Gross margin', period: 'Last 3 months', us: pct(recent), target: '50% or more', mark: up(recent, 50, 39),
    why: `The same metric for ${monthName(last3[0].month)} to ${monthName(last3[2].month)} only, so a good year cannot hide a bad quarter. Same target and bands as the row above.`,
  })
  if (y.net_margin_pct != null) rows.push({
    label: 'Net profit margin', period: YEAR, us: pct(y.net_margin_pct), target: '15% or more', mark: up(y.net_margin_pct, 15, 10),
    why: 'Net profit as a share of revenue, before corporation tax. On target is 15% or more (15% to 25% is the healthy range for agencies under 10 people). Close is 10% to 15%: the average digital agency made about 13% in 2025 (Promethean Research). Off target is under 10%. Note: the published figures are after the owners are paid. Ours has no founder salary in the costs, so it reads higher than a like-for-like figure would.',
  })
  if (overheads != null) rows.push({
    label: 'Overheads as % of revenue', period: YEAR, us: pct(overheads), target: '30% or less', mark: down(overheads, 30, 35),
    why: 'Every cost that is not cost of sales, as a share of revenue. Lower is better. On target is 30% or less (agency guides give 20% to 30% as the normal range). Close is 30% to 35%. Off target is over 35%.',
  })
  if (s.top_client_share_pct != null) rows.push({
    label: 'Largest client as % of revenue', period: YEAR, us: pct(s.top_client_share_pct), target: '20% or less', mark: down(s.top_client_share_pct, 20, 30),
    why: `Revenue from the largest client as a share of all revenue${s.top_client ? ` (${s.top_client})` : ''}. Lower is better. On target is 20% or less, the usual rule; buyers prefer 10% to 12%. Close is 20% to 30%. Off target is over 30%.`,
  })
  if (months != null) rows.push({
    label: 'Cash reserves', period: 'Today', us: `${Math.round(months * 10) / 10} months`, target: '3 months or more', mark: up(months, 3, 2),
    why: `Cash in the bank (${pounds(s.cash.total)}, tax pot included) divided by one month of costs (${pounds(s.breakeven.needed)}). On target is 3 months or more. Close is 2 to 3 months. Off target is under 2 months. There is no published survey figure for this: it is the common rule of thumb.`,
  })
  if (!rows.length) return <Empty>No benchmarks yet. They fill in after the next daily run.</Empty>
  return (
    <Table minWidth={620}
      cols={[{ head: 'Metric', width: 'minmax(190px, 1.4fr)' }, { head: 'Period', width: '110px' }, { head: 'Actual', width: '90px', right: true }, { head: 'Target', width: 'minmax(120px, 1fr)' }, { head: 'Status', width: '90px' }]}
      rows={rows.map((r) => ({ key: `${r.label} ${r.period}`, title: r.why, cells: [name(r.label), <span style={{ color: C.muted }}>{r.period}</span>, r.us, r.target, MARK_PILL[r.mark]] }))} />
  )
}

const CLIENT_PILL: Record<FinanceClient['status'], React.ReactNode> = {
  active: <Pill tone="green">Active</Pill>, paused: <Pill tone="amber">Paused</Pill>, ended: <Pill tone="grey">Ended</Pill>,
}
function clientTerms(c: FinanceClient) {
  if (!c.active || c.monthly == null) return ''
  const fee = `${foreign(c.monthly, c.currency || 'GBP')} a month`
  return c.notice ? `${fee} · ${c.notice}` : fee
}

/** Revenue by client over the last 12 complete months, biggest first, with who is still a client today. */
export function ClientsTable({ s }: { s: FinanceSnapshot }) {
  const rows = s.clients_12m || []
  if (!rows.length) return <Empty>No revenue by client in the snapshot yet. It fills in after the next daily run.</Empty>
  const total = s.clients_12m_total ?? rows.reduce((a, c) => a + c.revenue, 0)
  const active = rows.filter((c) => c.active)
  const activeShare = total ? (100 * active.reduce((a, c) => a + c.revenue, 0)) / total : null
  return (
    <>
      <Table minWidth={760}
        cols={[{ head: 'Client', width: 'minmax(130px, 1fr)' }, { head: 'Revenue', width: '100px', right: true }, { head: 'Share', width: '60px', right: true },
          { head: 'Last invoice', width: '100px' }, { head: 'Status', width: '80px' }, { head: 'Contract', width: 'minmax(200px, 1.4fr)' }]}
        rows={rows.map((c) => ({
          key: c.client, title: c.terms || undefined,
          cells: [name(c.client), pounds(c.revenue), pct(c.share_pct), c.last_invoice ? day(c.last_invoice, true) : 'None', CLIENT_PILL[c.status] || CLIENT_PILL.ended, clientTerms(c)],
        }))}
        foot={[{ key: 'total', title: 'Sales invoices less credit notes, before VAT, in pounds at the rate on each invoice.', cells: ['Last 12 months', pounds(total), '', '', '', ''] }]} />
      {s.top_client_share_pct != null && (
        <p style={{ margin: '8px 0 0', fontSize: 12, color: C.muted }}>
          Top client is {pct(s.top_client_share_pct)} of revenue{s.top_client ? ` (${s.top_client})` : ''}.
          {activeShare != null && ` Clients active today made ${pct(activeShare)} of it.`}
        </p>
      )}
    </>
  )
}

/** What the company owns and owes today, from Xero's balance sheet. */
export function BalanceSheetTable({ s }: { s: FinanceSnapshot }) {
  const b = s.balance_sheet
  if (!b) return <Empty>No balance sheet in the snapshot yet.</Empty>
  return (
    <Table minWidth={280}
      cols={[{ head: 'Balance sheet today', width: 'minmax(150px, 1fr)' }, { head: 'Amount', width: '110px', right: true }]}
      rows={[
        { key: 'a', title: 'Cash, money clients owe and equipment.', cells: [name('Everything owned'), pounds(b.total_assets, true)] },
        { key: 'l', title: "Tax, director's loans and unpaid bills.", cells: [name('Everything owed'), pounds(b.total_liabilities, true)] },
      ]}
      foot={[{ key: 'n', title: `Owned less owed. Made up of ${pounds(b.retained_earnings)} profit kept from earlier years and ${pounds(b.current_year_earnings)} this year.`,
        cells: ['Net worth on paper', <span style={{ color: b.net_assets < 0 ? C.red : undefined }}>{pounds(b.net_assets, true)}</span>] }]} />
  )
}

/** How current the books are, and the filing and payment dates ahead. */
export function BooksTables({ s }: { s: FinanceSnapshot }) {
  const b = s.books
  if (!b) return <Empty>No filing dates in the snapshot yet.</Empty>
  const today = Date.parse(`${s.as_of}T00:00:00Z`)
  const left = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - today) / 86400000)
  const state: [string, string | null, string][] = [
    ['Bank data in Xero to', b.newest_bank_transaction, 'The newest bank transaction in Xero. Every figure on this page stops here.'],
    ['Accounts filed to', b.accounts_filed_through, 'The last year end filed at Companies House.'],
    ['VAT returns filed to', b.vat_filed_through, 'The end of the last VAT quarter that has been filed.'],
    ['Year locked in Xero to', b.lock_date, 'Nothing dated on or before this can be changed in Xero without the accountant.'],
  ]
  return (
    <>
      <Table minWidth={280}
        cols={[{ head: 'The books', width: 'minmax(150px, 1fr)' }, { head: 'Date', width: '110px', right: true }]}
        rows={state.map(([label, date, title]) => ({ key: label, title, cells: [name(label), date ? day(date, true) : 'Not known'] }))} />
      {b.next_deadlines.length ? (
        <Table minWidth={360}
          cols={[{ head: 'Coming up', width: 'minmax(120px, 1fr)' }, { head: 'Due', width: '90px' }, { head: 'Status', width: '100px' }]}
          rows={b.next_deadlines.map((d) => {
            const n = left(d.date)
            return { key: `${d.label}${d.date}`, cells: [name(d.label), day(d.date, true), <Pill tone={n <= 30 ? 'amber' : 'blue'}>{n <= 0 ? 'Due today' : `In ${n} ${n === 1 ? 'day' : 'days'}`}</Pill>] }
          })} />
      ) : <Empty>No filing or payment dates ahead.</Empty>}
    </>
  )
}

export function CashTables({ s }: { s: FinanceSnapshot }) {
  const list = (title: string, items: NamedAmount[], total: number | null, totalLabel: string) => (
    <Table minWidth={280} cols={[{ head: title, width: 'minmax(140px, 1fr)' }, { head: 'Balance', width: '110px', right: true }]}
      rows={items.map((a) => ({ key: a.name, cells: [name(a.name), pounds(a.balance, true)] }))}
      foot={total == null ? undefined : [{ key: 'total', cells: [totalLabel, pounds(total, true)] }]} />
  )
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12, alignItems: 'start' }}>
      {s.cash.accounts.length ? list('Account', s.cash.accounts, s.cash.total, 'Total cash') : <Empty>No bank balances in the snapshot.</Empty>}
      {s.pots && s.pots.length
        ? list('Monzo pot', s.pots, s.pots.reduce((a, p) => a + p.balance, 0), 'Monzo total')
        : <Empty>Monzo pots are not in this snapshot.</Empty>}
    </div>
  )
}

export function InvoicesTable({ s }: { s: FinanceSnapshot }) {
  const inv = s.receivables.invoices
  if (!inv.length) return <Empty>Nothing is owed right now.</Empty>
  return (
    <Table minWidth={640}
      cols={[{ head: 'Client', width: 'minmax(150px, 1fr)' }, { head: 'Invoice', width: '90px' }, { head: 'Amount', width: '110px', right: true }, { head: 'Due', width: '100px' }, { head: 'Status', width: '150px' }]}
      rows={inv.map((i) => ({
        key: `${i.number}`,
        title: i.xero_due && i.contract_due && i.xero_due !== i.contract_due
          ? `Xero has this due ${day(i.xero_due, true)}. The contract's payment terms make it due ${day(i.contract_due, true)}, so that is the date used here.`
          : undefined,
        cells: [
          name(i.client), i.number || '',
          <span title={i.currency !== 'GBP' ? `${foreign(i.amount, i.currency)} at the rate on the invoice` : undefined}>{pounds(i.amount_gbp, true)}</span>,
          day(i.contract_due),
          i.overdue ? <Pill tone="red">Overdue {i.days_overdue} {i.days_overdue === 1 ? 'day' : 'days'}</Pill>
            : i.contract_due ? <Pill tone="blue">Due {day(i.contract_due)}</Pill> : <Pill tone="grey">No due date</Pill>,
        ],
      }))}
      foot={[{ key: 'total', cells: ['Total owed', '', pounds(s.receivables.total_gbp, true), '', s.receivables.overdue_gbp > 0 ? `${pounds(s.receivables.overdue_gbp)} overdue` : 'None overdue'] }]} />
  )
}

export function NotInvoicedTable({ s }: { s: FinanceSnapshot }) {
  const rows = [
    ...s.drafts.map((d) => ({
      key: `d${d.number}`, title: undefined as string | undefined,
      cells: [name(d.client), `Draft ${d.number || ''}, dated ${day(d.date)}`,
        <span title={d.currency !== 'GBP' ? `${foreign(d.amount, d.currency)} at the rate on the draft` : undefined}>{pounds(d.amount_gbp, true)}</span>,
        <Pill tone="violet">Draft in Xero</Pill>],
    })),
    ...s.pending.map((p, n) => ({
      key: `p${n}`, title: p.note || undefined,
      cells: [name(p.client), p.label, pounds(p.amount_gbp, true), <Pill tone="amber">Not invoiced</Pill>],
    })),
  ]
  if (!rows.length) return <Empty>No drafts and no pending work.</Empty>
  // No total row: a draft and a pending line can be the same work (the Global-e draft and its pending figure), so a sum would mislead.
  return (
    <Table minWidth={640}
      cols={[{ head: 'Client', width: 'minmax(130px, 0.8fr)' }, { head: 'What', width: 'minmax(180px, 1.4fr)' }, { head: 'Amount', width: '110px', right: true }, { head: 'Status', width: '150px' }]}
      rows={rows} />
  )
}

const taxPill = (t: FinanceTaxItem) => (t.kind === 'refund' ? <Pill tone="green">Coming back</Pill> : <Pill tone="amber">To pay</Pill>)

export function TaxTable({ s }: { s: FinanceSnapshot }) {
  const after = s.tax_pot == null ? null : s.tax_pot - s.tax.net_owed
  return (
    <Table minWidth={600}
      cols={[{ head: 'Tax', width: 'minmax(200px, 1fr)' }, { head: 'Amount', width: '110px', right: true }, { head: 'When', width: '110px' }, { head: 'Status', width: '150px' }]}
      rows={s.tax.items.map((t, n) => ({
        key: `${t.label}${n}`, title: t.basis,
        cells: [name(t.label), pounds(t.kind === 'refund' ? -t.amount : t.amount, true), day(t.due, true), taxPill(t)],
      }))}
      foot={[
        { key: 'net', title: 'Everything to pay, less anything coming back.', cells: ['Net tax owed', pounds(s.tax.net_owed, true), '', ''] },
        ...(s.tax_pot == null ? [] : [
          { key: 'pot', cells: ['In the Monzo tax pot', pounds(s.tax_pot, true), '', ''] },
          { key: 'after', title: 'What stays in the tax pot once every line above is settled.', cells: ['Left in the pot after tax', pounds(after, true), '', after != null && after < 0 ? <Pill tone="red">Pot is short</Pill> : <Pill tone="green">Pot covers it</Pill>] },
        ]),
      ]} />
  )
}

export function CostsTable({ s }: { s: FinanceSnapshot }) {
  const months = s.costs.months
  if (!months.length) return <Empty>No monthly costs in the snapshot.</Empty>
  return (
    <Table minWidth={520}
      cols={[{ head: 'Month', width: 'minmax(110px, 1fr)' }, { head: 'Team', width: '110px', right: true }, { head: 'Tools and other', width: '130px', right: true }, { head: 'Total costs', width: '120px', right: true }]}
      rows={months.map((m) => ({ key: `${m.month}`, cells: [name(monthName(m.month)), pounds(m.team), pounds(m.tools), pounds(m.total)] }))} />
  )
}

export function BreakevenTable({ s }: { s: FinanceSnapshot }) {
  const gap = s.breakeven.gap
  return (
    <Table minWidth={520}
      cols={[{ head: 'Contracted income', width: 'minmax(160px, 1fr)' }, { head: 'Per month', width: '140px', right: true }, { head: 'In pounds', width: '120px', right: true }]}
      rows={s.contracts.map((c) => ({
        key: c.client, title: [c.notice, c.note].filter(Boolean).join('. ') || undefined,
        cells: [name(c.client), foreign(c.monthly, c.currency), pounds(c.monthly_gbp)],
      }))}
      foot={[
        { key: 'in', cells: ['Contracted income a month', '', pounds(s.breakeven.contracted)] },
        { key: 'out', title: `Total costs in ${monthName(s.costs.last_full_month?.month)}, the last full month.`, cells: ['Costs a month', '', pounds(s.breakeven.needed)] },
        { key: 'gap', title: 'Costs less contracted income. Hourly and one-off work is not counted as contracted.', cells: [gap > 0 ? 'Short of break-even' : 'Ahead of break-even', '', <span style={{ color: gap > 0 ? C.red : C.green }}>{pounds(Math.abs(gap))}</span>] },
      ]} />
  )
}

export function LoansTable({ s }: { s: FinanceSnapshot }) {
  if (!s.loans.length) return <Empty>No director's loan balances.</Empty>
  const o = s.owner_pay
  const repaid = (n: string) => o?.by_director.find((d) => d.name === n)?.repaid
  const since = o ? day(o.since, true) : ''
  const pill = (l: NamedAmount) => (l.balance >= 0 ? <Pill tone="blue">Company owes them</Pill> : <Pill tone="amber">They owe the company</Pill>)
  return (
    <>
      {o ? (
        <Table minWidth={520}
          cols={[{ head: 'Director', width: 'minmax(150px, 1fr)' }, { head: 'Paid back this year', width: '140px', right: true }, { head: 'Balance', width: '120px', right: true }, { head: 'Status', width: '170px' }]}
          rows={s.loans.map((l) => ({
            key: l.name, title: `Loan repaid to this director since ${since}, less anything new they lent.`,
            cells: [name(l.name), pounds(repaid(l.name) ?? 0, true), pounds(Math.abs(l.balance), true), pill(l)],
          }))} />
      ) : (
        <Table minWidth={360}
          cols={[{ head: 'Director', width: 'minmax(150px, 1fr)' }, { head: 'Balance', width: '120px', right: true }, { head: 'Status', width: '170px' }]}
          rows={s.loans.map((l) => ({ key: l.name, cells: [name(l.name), pounds(Math.abs(l.balance), true), pill(l)] }))} />
      )}
      {o && (
        <p title={o.note} style={{ margin: '8px 0 0', fontSize: 12, color: C.muted, cursor: o.note ? 'help' : undefined }}>
          Director salaries since {since}: {Math.abs(o.salary_ytd) < 0.005 ? 'none' : pounds(o.salary_ytd)}.
        </p>
      )}
    </>
  )
}

/** Work done but not on a sent invoice yet: drafts in Xero plus anything listed as pending. */
export const notInvoiced = (s: FinanceSnapshot) => s.drafts.reduce((a, d) => a + d.amount_gbp, 0) + s.pending.reduce((a, p) => a + p.amount_gbp, 0)

/** The same months two ways, side by side: what we billed (did we make money) and what moved in the bank (did we get paid). */
export function MonthTables({ s }: { s: FinanceSnapshot }) {
  const flow = s.cash_flow || []
  const pnl = new Map((s.pnl_months || []).map((m) => [m.month, m]))
  const months = flow.map((m) => m.month)
  if (!months.length) return <Empty>No months yet. They fill in after the next daily run.</Empty>
  const done = flow.filter((m) => m.complete)
  const unpaid = (month: string) => s.receivables.invoices.filter((i) => (i.date || '').slice(0, 7) === month).reduce((a, i) => a + i.amount_gbp, 0)
  const tone = (n: number) => <span style={{ color: n < 0 ? C.red : C.green }}>{pounds(n)}</span>
  const label = (m: { month: string; complete: boolean }) => name(`${monthName(m.month)}${m.complete ? '' : ' so far'}`)
  const sum = (f: (month: string) => number) => done.reduce((a, m) => a + f(m.month), 0)
  const billed = (m: string) => pnl.get(m)?.revenue ?? 0
  const profit = (m: string) => pnl.get(m)?.net_profit ?? 0
  const open = months.reduce((a, m) => a + unpaid(m), 0)
  const later = notInvoiced(s)
  const split = flow.some((m) => m.split)
  const paid = done.reduce((a, m) => a + (m.split?.loans || 0), 0)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 12, alignItems: 'start' }}>
        <Table minWidth={430}
          cols={[{ head: 'Billed', width: 'minmax(96px, 1fr)' }, { head: 'Invoiced', width: '74px', right: true }, { head: 'Costs', width: '70px', right: true }, { head: 'Profit', width: '70px', right: true }, { head: 'Unpaid', width: '70px', right: true }]}
          rows={flow.map((m) => ({
            key: m.month, title: 'Counted in the month of the invoice, whether or not it has been paid. Before VAT and corporation tax. Unpaid = invoices dated that month that are still owed.',
            cells: [label(m), pounds(billed(m.month)), pounds(billed(m.month) - profit(m.month)), tone(profit(m.month)), unpaid(m.month) ? <span style={{ color: C.amber, fontWeight: 600 }}>{pounds(unpaid(m.month))}</span> : ''],
          }))}
          foot={[
            { key: 'sum', title: `The ${done.length} complete months added up. Unpaid is every open invoice above.`, cells: [`${done.length} months`, pounds(sum(billed)), pounds(sum((m) => billed(m) - profit(m))), tone(sum(profit)), open ? pounds(open) : ''] },
            ...(later > 0 ? [{ key: 'later', title: 'Work done, with an invoice still in draft. Not in any month above, so recent months look worse than they are.', cells: ['Not invoiced', pounds(later), '', tone(later), ''] }] : []),
            ...(paid > 0 ? [{ key: 'pay', title: 'What the directors took as loan repayments in these months. Xero does not count it as a cost, but the business has to find it.', cells: ['Director pay', '', pounds(paid), tone(-paid), ''] }] : []),
            ...(later > 0 || paid > 0 ? [{ key: 'end', title: 'Profit above, plus work not invoiced yet, less director pay.', cells: ['Result', '', '', tone(sum(profit) + later - paid), ''] }] : []),
          ]} />
        <Table minWidth={430}
          cols={[{ head: 'Bank', width: 'minmax(96px, 1fr)' }, { head: 'Money in', width: '76px', right: true }, { head: 'Money out', width: '82px', right: true }, { head: 'Change', width: '72px', right: true }, { head: 'Balance', width: '72px', right: true }]}
          rows={flow.map((m) => ({
            key: m.month, title: m.complete ? 'Counted on the day the money moved. A late client shows here in the month it finally pays.' : 'This month so far, up to the newest bank transaction in Xero.',
            cells: [label(m), pounds(m.in), pounds(m.out), tone(m.net), pounds(m.bank)],
          }))}
          foot={[{ key: 'sum', title: `The ${done.length} complete months added up.`, cells: [`${done.length} months`, pounds(done.reduce((a, m) => a + m.in, 0)), pounds(done.reduce((a, m) => a + m.out, 0)), tone(done.reduce((a, m) => a + m.net, 0)), ''] }]} />
      </div>
      {split && (
        <Table minWidth={480}
          cols={[{ head: 'Money out', width: 'minmax(110px, 1fr)' }, { head: 'Team', width: '80px', right: true }, { head: 'Tools and other', width: '128px', right: true }, { head: 'Tax', width: '70px', right: true }, { head: 'Director pay', width: '96px', right: true }, { head: 'Total', width: '76px', right: true }]}
          rows={flow.filter((m) => m.split).map((m) => ({
            key: m.month, title: 'Team pay runs every two weeks, so some months have three. Director pay is taken as loan repayments: tax free, and not a cost in Xero, so it is not in the costs or profit above. Tools and other is everything else.',
            cells: [label(m), pounds(m.split!.team), pounds(m.split!.tools), m.split!.tax ? pounds(m.split!.tax) : '', m.split!.loans ? pounds(m.split!.loans) : '', name(pounds(m.out))],
          }))} />
      )}
    </div>
  )
}

export const lasts = (n: number | null | undefined) => (n == null ? 'No limit' : `${n} ${n === 1 ? 'month' : 'months'}`)
const lastsPill = (n: number | null) => (n == null || n >= 6 ? <Pill tone="green">Safe</Pill> : n >= 3 ? <Pill tone="amber">Watch</Pill> : <Pill tone="red">Danger</Pill>)

/** What happens if clients leave, the limits that tell us to act, and the plan. */
export function SafetyTables({ s }: { s: FinanceSnapshot }) {
  const f = s.safety
  if (!f) return <Empty>No stress test yet. It fills in after the next daily run.</Empty>
  const pay = f.director_monthly_pay || 0
  const why = (cut: boolean) => (cut
    ? `No income. Contractors are paid through ${f.notice_months === 1 ? 'one month' : `${f.notice_months} months`} of notice, then costs drop to the core tools only.${pay ? ' Director pay is taken as loan repayments.' : ''}`
    : `Cash with the tax owed taken off, divided by costs less the income left. Nothing is cut.${pay ? ' Costs include director pay, which is taken as loan repayments and is not in the costs elsewhere on this page.' : ''} Money clients owe us and hourly work are left out.`)
  const age = s.xero_newest_bank_transaction ? Math.round((Date.parse(s.as_of) - Date.parse(s.xero_newest_bank_transaction)) / 86400000) : null
  const ok = (good: boolean, bad = 'Act now') => (good ? <Pill tone="green">On target</Pill> : <Pill tone="amber">{bad}</Pill>)
  const limits = [
    ...f.limits.map((l) => ({ label: `${l.months} months of costs`, now: pounds(f.cash_after_tax), target: pounds(l.amount), pill: f.cash_after_tax >= l.amount ? <Pill tone="green">On target</Pill> : <Pill tone="red">Act now</Pill>, title: `Cash with the tax owed taken off. If it falls below this: ${l.then.toLowerCase()}.` })),
    ...(s.tax_pot == null ? [] : [{ label: 'Tax set aside', now: pounds(s.tax_pot), target: pounds(s.tax.net_owed), pill: ok(s.tax_pot >= s.tax.net_owed), title: 'The Monzo tax pot against all tax owed. The tax pot is counted in the cash above.' }]),
    ...(f.top_contract_pct == null ? [] : [{ label: 'Largest contract', now: pct(f.top_contract_pct), target: '50% or less', pill: ok(f.top_contract_pct <= 50, 'Too high'), title: `${f.top_contract || 'The largest client'} as a share of contracted income.` }]),
    ...(age == null ? [] : [{ label: 'Bank data age', now: `${age} ${age === 1 ? 'day' : 'days'}`, target: '3 days or less', pill: ok(age <= 3, 'Out of date'), title: 'Days since the newest bank transaction in Xero. Older than 3 days means the feed has stalled or lines are waiting to be matched.' }]),
    ...f.checks.map((c) => ({ label: c.label, now: c.now, target: c.target, pill: ok(c.ok, 'Check'), title: c.note })),
  ]
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Table minWidth={540}
        cols={[{ head: 'If this happens', width: 'minmax(124px, 1fr)' }, { head: 'Cash lasts', width: '82px', right: true }, { head: 'Status', width: '70px' }, { head: 'Income a month', width: '110px', right: true }, { head: 'Costs a month', width: '112px', right: true }]}
        rows={f.scenarios.map((r) => ({ key: r.label, title: why(r.cut), cells: [name(r.label), lasts(r.months), lastsPill(r.months), pounds(r.income), pounds(r.costs)] }))} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12, alignItems: 'start' }}>
        <Table minWidth={430}
          cols={[{ head: 'Limits', width: 'minmax(110px, 1fr)' }, { head: 'Now', width: '92px', right: true }, { head: 'Target', width: '92px', right: true }, { head: 'Status', width: '90px' }]}
          rows={limits.map((l) => ({ key: l.label, title: l.title, cells: [name(l.label), l.now, l.target, l.pill] }))} />
        {f.plan.length > 0 && (
          <Table minWidth={260}
            cols={[{ head: 'When', width: '76px' }, { head: 'If clients leave', width: 'minmax(150px, 1fr)' }]}
            rows={f.plan.map((p, n) => ({ key: `p${n}`, cells: [name(p.when), p.do] }))} />
        )}
      </div>
    </div>
  )
}

/** Every financial year since the company started, the newest last. */
export function YearsTable({ s }: { s: FinanceSnapshot }) {
  const tone = (v: string) => (v === 'Filed' ? 'green' : v === 'Open' ? 'blue' : 'amber') as 'green' | 'blue' | 'amber'
  return (
    <Table minWidth={720}
      cols={[{ head: 'Year', width: 'minmax(130px, 1fr)' }, { head: 'Status', width: '84px' }, { head: 'Revenue', width: '84px', right: true }, { head: 'Gross profit', width: '98px', right: true }, { head: 'Net profit', width: '84px', right: true }, { head: 'Tax', width: '64px', right: true }, { head: 'Cash', width: '74px', right: true }, { head: 'Net assets', width: '84px', right: true }]}
      rows={(s.years || []).map((y) => ({ key: y.label, title: y.note, cells: [name(y.label), <Pill tone={tone(y.status)}>{y.status}</Pill>, pounds(y.revenue), pounds(y.gross_profit), signed(y.net_profit), pounds(y.tax), pounds(y.cash), pounds(y.net_assets)] }))} />
  )
}
