/**
 * The Finance page: one page a finance lead or a buyer can read top to bottom (Jamie, 6 Dec 2026: "a single page that
 * has the core things"): revenue and profit for the last 12 months, agency benchmarks, charts, revenue by client, then
 * cash, what clients owe (by the contract's due date), work not invoiced yet, tax owed against the Monzo tax pot,
 * monthly costs against contracted income, the directors' loans, and how current the books are.
 * Ported from the dashboard (src/pages/new-ux/FinancePage.tsx) on 7 Dec 2026, when finance moved out of the shared
 * dashboard: the figures show what people are paid, so the page, its data and its job are private (Jamie and Darcy).
 * Getting in and loading the snapshot is App.tsx; this file only draws a snapshot it is handed.
 */
import React from 'react'
import { C, CardHead, Empty, FONT, SourceButton, SourcePanel, card, fmtDate, useToggle } from './shared'
import { FinanceCharts } from './FinanceCharts'
import { BalanceSheetTable, BooksTables, BreakevenTable, CashTables, ClientsTable, CompareTable, CostsTable, InvoicesTable, LoansTable, MonthTables, NotInvoicedTable, PnlTable, SafetyTables, TaxTable, Tile, YearsTable, lasts, monthName, notInvoiced, pct, pounds } from './FinanceParts'
import { DirectorPay } from './DirectorPay'
import type { FinanceSnapshot } from './types'

const STALE_DAYS = 2   // the job runs daily; a snapshot older than this means it has stopped

export default function FinancePage({ snapshot, checkedAt }: { snapshot: FinanceSnapshot | null; checkedAt: string | null }) {
  const [src, toggleSrc] = useToggle()
  const s = snapshot
  const checked = checkedAt ? new Date(checkedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null
  const ageDays = s?.as_of ? (Date.now() - Date.parse(`${s.as_of}T00:00:00Z`)) / 86400000 : null
  const stale = ageDays != null && ageDays > STALE_DAYS
  const dataTo = s?.xero_newest_bank_transaction || null
  const syncNote = s ? (
    <span title={`Read from Xero and Monzo every day at 05:50 UTC by the private finance job. The page can't be newer than Xero: it only has what the bank feeds brought in and what has been reconciled.${stale ? ' The last snapshot is more than 2 days old, so the daily job has stopped.' : ''}`}
      style={{ fontSize: 11.5, color: stale ? C.amber : C.faint, fontWeight: stale ? 600 : 400, cursor: 'help' }}>
      {dataTo ? `Xero data to ${fmtDate(dataTo, true)}` : `Snapshot of ${fmtDate(s.as_of, true)}`}{checked ? ` · checked ${checked}` : ''}
    </span>
  ) : null
  const overdueCount = s ? s.receivables.invoices.filter((i) => i.overdue).length : 0
  const pay = s?.safety?.director_monthly_pay || 0
  const gap = (s?.breakeven.gap ?? 0) + pay
  const year = s?.ttm
  const run = s?.runway
  const yearSpan = year?.from && year?.to ? `${monthName(year.from)} to ${monthName(year.to)}` : 'The last 12 complete months'
  const growth = year?.revenue_growth_pct
  const flows = (s?.cash_flow || []).filter((m) => m.complete)
  const flow = flows[flows.length - 1]
  const flowBefore = flows[flows.length - 2]
  const worst = s?.safety?.scenarios.find((r) => r.income === 0 && !r.cut)
  return (
      <main style={{ minHeight: 'calc(100vh - 52px)', background: C.paper, fontFamily: FONT, color: C.ink, padding: '24px 16px 48px', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {stale && (
            <div role="status" style={{ padding: '10px 14px', borderRadius: 10, background: C.amberBg, color: C.amber, fontSize: 13, fontWeight: 600 }}>
              These figures are from {fmtDate(s?.as_of, true)}. The daily job has not saved a newer snapshot for more than 2 days.
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Finance</h1>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: C.muted }}>Revenue, profit, clients, cash, tax and the books on one page.</p>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>{syncNote}{s && <SourceButton open={src} onToggle={toggleSrc} />}</span>
          </div>
          {!s && (
            <section style={card}>
              <CardHead title="No snapshot yet" />
              <div style={{ marginTop: 10 }}><Empty>The daily finance job has not saved a snapshot yet. It runs at 05:50 UTC and this page fills in after it.</Empty></div>
            </section>
          )}
          {s && (
            <>
              {src && <SourcePanel rows={[
                ['Comes from', 'Xero: the balance sheet, the profit and loss report and sales invoices. Monzo: the business account and its pots. Read every day at 05:50 UTC by the finance job, which runs from a private repo.'],
                ['Revenue and profit', 'Each month is its own profit and loss report from Xero, by invoice date, before VAT. Cost of sales is the delivery team and client tools. Gross profit = revenue less cost of sales. Overheads is every other cost. Net profit = gross profit less overheads, before corporation tax, and no director salary is in the costs.'],
                ['Cash', 'Monzo is read live from the bank, pots included, because Xero lags until its lines are matched. Wise and Stripe come from Xero.'],
                ['Cash over time', 'Cash at month end is the bank section of Xero’s balance sheet at each month end. From 6 Dec 2026 the daily job also saves one point a day (cash, tax pot, tax owed, owed to us) inside the snapshot.'],
                ['Month by month', 'Billed is Xero’s profit and loss report: work counted in the month of its invoice, paid or not. Bank is Xero’s Bank Summary report: money counted on the day it moved, with moves between our own accounts taken off.'],
                ['Safety net', 'Cash with the tax owed taken off, against last month’s costs and the contracts in force. What we cut, the limits and the plan come from the settings file.'],
                ['Year by year', 'Filed years are fixed figures from the accounts. Last year and this year so far come from Xero. Net profit is before corporation tax.'],
                ['Director pay', 'The same take-home paid in different ways, using published UK tax rates. The loan is what the company owes both directors in Xero. Shares and the monthly amount come from the settings file. An estimate, not advice.'],
                ['Agency benchmarks', 'Actual figures are worked out from the same snapshot. Gross margin = gross profit / revenue. Net profit margin = net profit / revenue. Cash reserves = cash / one month of costs. The targets are fixed text from published surveys and guides (BenchPress 2025, Promethean Research 2025, agency finance guides), so they only change when someone updates them in the page code.'],
                ['Clients', 'Sales invoices less credit notes for the last 12 complete months, in pounds at the rate on each invoice. Active means there is a contract in the settings file. Paused and ended come from the same file and the last invoice date.'],
                ['Due dates', 'An invoice is due on its date plus the client’s contract payment terms, which can differ from the due date typed into Xero. Hover an invoice to see both.'],
                ['Tax', 'VAT is the VAT balance in Xero today. Last year’s corporation tax is the provision in Xero. This year’s is an estimate: 19% of profit so far with depreciation added back. Nothing here is filed or paid from this page.'],
                ['Costs', 'Team is contractor pay. Tools and other is every other cost in Xero except corporation tax, depreciation and currency gains or losses.'],
                ['Kept current', 'Contracts, payment terms and pending work are a settings file in the private repo (jobs/finance_config.json). A new client or a billed pending item means editing that file.'],
                ['Stored in', 'A private database that only Jamie and Darcy can open, each with a personal key. It is separate from the dashboard, its database and its hosting.'],
              ]} />}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(max(150px, 22%), 1fr))', gap: 12 }}>
                {year && (
                  <Tile title="Revenue, 12 months" value={pounds(year.revenue)}
                    sub={growth == null ? yearSpan : `${growth >= 0 ? 'Up' : 'Down'} ${pct(Math.abs(growth))} on the year before`}
                    hint={`${yearSpan}, before VAT.${year.prior_revenue != null ? ` The 12 months before that were ${pounds(year.prior_revenue)}.` : ''}`} />
                )}
                {year && (
                  <Tile title="Net profit, 12 months" value={pounds(year.net_profit)} tone={year.net_profit < 0 ? 'red' : undefined}
                    sub={year.net_margin_pct == null ? yearSpan : `Net profit margin ${pct(year.net_margin_pct)}`}
                    hint={`Revenue less cost of sales and overheads, before corporation tax. No director salary is in the costs.${year.gross_margin_pct != null ? ` Gross margin is ${pct(year.gross_margin_pct)}.` : ''}`} />
                )}
                <Tile title="Cash" value={pounds(s.cash.total)}
                  sub={worst ? `Lasts ${lasts(worst.months)} if every client left` : run?.months != null ? `Lasts about ${Math.round(run.months)} months at this gap` : run ? 'Income covers costs' : `${s.cash.accounts.length} ${s.cash.accounts.length === 1 ? 'account' : 'accounts'} in Xero`}
                  hint={`The live Monzo balance with every pot, plus Wise and Stripe from Xero.${run?.months != null ? ` ${run.basis || ''}. With the tax owed set aside it lasts about ${Math.round(run.months_after_tax ?? 0)} months.` : ''}`} />
                {flow && (
                  <Tile title="Money in" value={pounds(flow.in)}
                    sub={`${monthName(flow.month)}${flowBefore ? ` · ${pounds(flowBefore.in)} the month before` : ''}`}
                    hint="Money that reached the bank in the last full month, before anything went out. Moves between our own accounts are left out." />
                )}
                {flow && (
                  <Tile title="Money out" value={pounds(flow.out)} tone={flow.out > flow.in ? 'red' : undefined}
                    sub={`${monthName(flow.month)}${flowBefore ? ` · ${pounds(flowBefore.out)} the month before` : ''}`}
                    hint="Everything that left the bank in the last full month: suppliers, the team, tax and loan repayments, VAT included. It can differ from the costs on this page, which count a bill in the month it was for." />
                )}
                <Tile title="Owed to us" value={pounds(s.receivables.total_gbp + notInvoiced(s))} tone={overdueCount ? 'red' : undefined}
                  sub={`${pounds(s.receivables.total_gbp)} invoiced${overdueCount ? `, ${pounds(s.receivables.overdue_gbp)} late` : ''}${notInvoiced(s) ? ` · ${pounds(notInvoiced(s))} not yet` : ''}`}
                  hint="Sent invoices not paid yet, plus work done with an invoice still in draft. Late is counted from the contract's due date, not the date typed into Xero. The safety net counts none of it." />
                <Tile title="Tax owed" value={pounds(s.tax.net_owed)}
                  sub={s.tax_pot == null ? 'Tax pot not connected' : `Tax pot ${pounds(s.tax_pot)}`}
                  hint="VAT plus corporation tax for last year and this year so far, less any VAT coming back. Dates are in the Tax table." />
                <Tile title="Monthly gap" value={gap > 0 ? `${pounds(gap)} short` : `${pounds(-gap)} ahead`} tone={gap > 0 ? 'red' : 'green'}
                  sub={`Costs ${pounds(s.breakeven.needed)}${pay ? ` + director pay ${pounds(pay)}` : ''}, contracted ${pounds(s.breakeven.contracted)}`}
                  hint={`Costs in ${monthName(s.costs.last_full_month?.month)} (the last full month) plus director pay, against income under contract each month. Director pay is taken as loan repayments, so Xero does not count it as a cost. Hourly and one-off work is not counted.`} />
              </div>

              {flow && (
                <section style={card}>
                  <CardHead title="Month by month" />
                  <div style={{ marginTop: 10 }}><MonthTables s={s} /></div>
                </section>
              )}

              {s.safety && (
                <section style={card}>
                  <CardHead title="Safety net" />
                  <div style={{ marginTop: 10 }}><SafetyTables s={s} /></div>
                </section>
              )}

              {s.director_pay && (
                <section style={card}>
                  <CardHead title="Director pay" right={
                    <span title="UK rates for 2026-27 and 2027-28, checked on GOV.UK on 11 Dec 2026. An estimate for planning: an accountant should confirm it before the first payday."
                      style={{ fontSize: 11.5, color: C.faint, cursor: 'help', whiteSpace: 'nowrap' }}>Estimate</span>} />
                  <div style={{ marginTop: 10 }}><DirectorPay s={s} /></div>
                </section>
              )}

              {year && (
                <section style={card}>
                  <CardHead title="Agency benchmarks" right={
                    <span title="Targets come from published agency surveys and guides (BenchPress 2025 for UK agencies, Promethean Research 2025, and agency finance guides), checked 6 Dec 2026. Status: On target = meets the target. Close = misses the target but is near the industry average. Off target = below that. Hover a row for its source and exact bands."
                      style={{ fontSize: 11.5, color: C.faint, cursor: 'help', whiteSpace: 'nowrap' }}>Actual against target · hover a row for the source</span>} />
                  <div style={{ marginTop: 10 }}><CompareTable s={s} /></div>
                </section>
              )}

              {s.pnl_months && s.pnl_months.some((m) => m.complete) && (
                <section style={card}>
                  <CardHead title="Charts" right={
                    <span title="Drawn from the same daily snapshot as the tables below. Hover a bar or a point for its figures."
                      style={{ fontSize: 11.5, color: C.faint, cursor: 'help', whiteSpace: 'nowrap' }}>Hover a bar or a point for its figures</span>} />
                  <div style={{ marginTop: 14 }}><FinanceCharts s={s} /></div>
                </section>
              )}

              {s.years && s.years.length > 0 && (
                <section style={card}>
                  <CardHead title="Year by year" />
                  <div style={{ marginTop: 10 }}><YearsTable s={s} /></div>
                </section>
              )}

              <section style={card}>
                <CardHead title="Revenue and profit by month" right={year?.gross_margin_pct != null ? (
                  <span title="Last 12 months. Gross margin = gross profit / revenue (what is left after cost of sales). Net profit margin = net profit / revenue (what is left after overheads too)."
                    style={{ fontSize: 11.5, color: C.faint, cursor: 'help', whiteSpace: 'nowrap' }}>
                    Gross margin {pct(year.gross_margin_pct)} · Net profit margin {pct(year.net_margin_pct)}
                  </span>) : undefined} />
                <div style={{ marginTop: 10 }}><PnlTable s={s} /></div>
              </section>

              <section style={card}>
                <CardHead title="Clients" right={s.clients_12m ? (
                  <span style={{ fontSize: 11.5, color: C.faint, whiteSpace: 'nowrap' }}>Revenue in the last 12 months</span>) : undefined} />
                <div style={{ marginTop: 10 }}><ClientsTable s={s} /></div>
              </section>

              <section style={card}>
                <CardHead title="Cash" />
                <div style={{ marginTop: 10 }}><CashTables s={s} /></div>
                {(s.notes || []).map((n) => <p key={n} style={{ margin: '8px 0 0', fontSize: 11.5, color: C.faint }}>{n}</p>)}
              </section>

              <section style={card}>
                <CardHead title="Invoices owed" />
                <div style={{ marginTop: 10 }}><InvoicesTable s={s} /></div>
              </section>

              <section style={card}>
                <CardHead title="Not invoiced yet" />
                <div style={{ marginTop: 10 }}><NotInvoicedTable s={s} /></div>
              </section>

              <section style={card}>
                <CardHead title="Tax" />
                <div style={{ marginTop: 10 }}><TaxTable s={s} /></div>
              </section>

              <section style={card}>
                <CardHead title="Income against costs" right={
                  <span title="Net profit in Xero since the financial year started on 1 May." style={{ fontSize: 11.5, color: C.faint, cursor: 'help', whiteSpace: 'nowrap' }}>Profit this year so far {pounds(s.profit_ytd)}</span>} />
                <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12, alignItems: 'start' }}>
                  <CostsTable s={s} />
                  <BreakevenTable s={s} />
                </div>
              </section>

              <section style={card}>
                <CardHead title="Director's loans" />
                <div style={{ marginTop: 10 }}><LoansTable s={s} /></div>
              </section>

              <section style={card}>
                <CardHead title="Books" />
                <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12, alignItems: 'start' }}>
                  <BalanceSheetTable s={s} />
                  <BooksTables s={s} />
                </div>
              </section>
            </>
          )}
        </div>
      </main>
  )
}
