/**
 * Director pay: what is the cheapest way to pay the household the same money? Compares loan repayments, salaries and
 * dividends for both directors (src/pay.ts does the sums), then gives the monthly plan and the smaller wins.
 */
import React, { useState } from 'react'
import { C, Empty, Pill, input } from './shared'
import { Table, monthName, name, pounds } from './FinanceParts'
import { payOptions, thisYear } from './pay'
import type { OtherPay, PayOption, Person } from './pay'
import type { FinanceSnapshot } from './types'

const OTHER: [OtherPay, string][] = [['none', 'None'], ['basic', 'Under £50,270'], ['higher', 'Over £50,270']]
const label: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.muted, fontWeight: 600 }

export function DirectorPay({ s }: { s: FinanceSnapshot }) {
  const cfg = s.director_pay
  const [monthly, setMonthly] = useState(String(cfg?.monthly_take_home ?? 3000))
  const [others, setOthers] = useState<OtherPay[]>((cfg?.people || []).map((p) => p.other_pay || 'none'))
  if (!cfg || cfg.people.length !== 2) return <Empty>No director pay settings yet. They fill in after the next daily run.</Empty>
  const people: Person[] = cfg.people.map((p, i) => ({ name: p.name, shares: p.shares, other: others[i] || 'none' }))
  const want = Math.min(20000, Math.max(0, Number(monthly) || 0))
  const jar = s.loans.reduce((a, l) => a + Math.max(0, l.balance), 0)
  const options = want > 0 ? payOptions(people, jar, want * 12) : []
  const best = options[0]
  const today = new Date(`${s.as_of}T12:00:00Z`)
  const after = cfg.shares_after_wedding
  // Worth of moving shares once the loan is used up, when dividends carry most of the pay.
  const movedSaves = best && after ? payOptions(people, 0, want * 12)[0].netTax - payOptions(people.map((p, i) => ({ ...p, shares: after[i] })), 0, want * 12)[0].netTax : 0
  const now = thisYear(people, jar, want, today)
  const next = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 15))
  const short = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  const money = (n: number) => (Math.abs(n) < 0.5 ? '' : pounds(n))
  const left = Math.max(0, jar - now.loan * now.months)
  const lasts = (perMonth: number, from: Date, pot: number) => {
    if (perMonth < 1) return 'Not used'
    const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + Math.max(0, Math.floor(pot / perMonth) - 1), 15))
    return monthName(d.toISOString().slice(0, 7))
  }
  const april = new Date(Date.UTC(today.getUTCMonth() >= 3 ? today.getUTCFullYear() + 1 : today.getUTCFullYear(), 3, 15))
  const why = (o: PayOption) => [
    ...o.salaries.map((x, i) => (x > 0.5 ? `${people[i].name} salary ${pounds(x)}` : '')),
    o.loan > 0.5 ? `loan repaid ${pounds(o.loan)}` : '', o.dividends > 0.5 ? `dividends ${pounds(o.dividends)}, split by shares` : '',
    o.employerNi > 0.5 ? `employer National Insurance ${pounds(o.employerNi)}` : '',
  ].filter(Boolean).join(' · ')
  const deduct = best ? best.salaries.reduce((a, b) => a + b, 0) + best.employerNi : 0
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
        <label style={label} title="What you both take home each month, together, however it is paid.">Monthly take-home £
          <input inputMode="numeric" value={monthly} onChange={(e) => setMonthly(e.target.value.replace(/[^0-9.]/g, ''))} style={{ ...input, width: 84, height: 30 }} /></label>
        {people.map((p, i) => (
          <label key={p.name} style={label} title={`Pay ${p.name} gets from anywhere else. It uses up their tax-free amount, so it changes the answer.`}>{p.name}’s other pay
            <select value={p.other} onChange={(e) => setOthers(people.map((q, n) => (n === i ? (e.target.value as OtherPay) : q.other)))} style={{ ...input, width: 136, height: 30 }}>
              {OTHER.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select></label>
        ))}
      </div>
      {!best ? <Empty>Enter a monthly take-home to compare the options.</Empty> : (
        <>
          <Table minWidth={560}
            cols={[{ head: 'A full year', width: 'minmax(112px, 1fr)' }, { head: 'Status', width: '54px' }, { head: 'Net tax', width: '66px', right: true }, { head: 'Tax paid', width: '74px', right: true }, { head: 'Company tax saved', width: '138px', right: true }, { head: 'Loan left', width: '74px', right: true }]}
            rows={options.map((o, n) => ({
              key: o.label, title: `${why(o)}. Take home ${pounds(o.takeHome)}. Net tax is tax paid less company tax saved: a minus means you are better off. Any tax-free loan left over is for later.`,
              cells: [name(o.label), n === 0 ? <Pill tone="green">Best</Pill> : '',
                <span style={{ fontWeight: 600, color: o.netTax < 0 ? C.green : C.red }}>{pounds(Math.round(o.netTax) || 0)}</span>, pounds(o.personalTax + o.employerNi), pounds(o.companyTaxSaved), pounds(o.loanLeft)],
            }))} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 12, alignItems: 'start' }}>
            <Table minWidth={400}
              cols={[{ head: 'Best plan', width: 'minmax(88px, 1fr)' }, ...people.map((p) => ({ head: p.name, width: '66px', right: true })), { head: 'Loan', width: '62px', right: true }, { head: 'Dividend', width: '70px', right: true }, { head: 'Loan lasts', width: '80px', right: true }]}
              rows={[
                ...(now.months > 0 ? [{ key: 'now', title: 'Monthly, for the rest of this tax year. Salary needs payroll set up before the first payday.', cells: [name(now.months === 1 ? short(next) : `${short(next)} to Mar`), money(now.salaries[0]), money(now.salaries[1]), money(now.loan), '', now.loan < 1 ? 'Not used' : lasts(now.loan, next, jar)] }] : []),
                { key: 'after', title: 'Monthly, from the new tax year.', cells: [name(`From ${monthName(april.toISOString().slice(0, 7))}`), money(best.salaries[0] / 12), money(best.salaries[1] / 12), money(best.loan / 12), money(best.dividends / 12), lasts(best.loan / 12, april, left)] },
                { key: 'today', title: 'What happens now: loan repayments only.', cells: [<span style={{ color: C.muted }}>If nothing changes</span>, '', '', money(want), '', lasts(want, next, jar)] },
              ]} />
            <Table minWidth={330}
              cols={[{ head: 'Also worth it', width: 'minmax(96px, 1fr)' }, { head: 'Worth', width: '96px', right: true }, { head: 'When', width: '92px' }]}
              rows={[
                { key: 'profit', title: `Salaries only save company tax if there is profit to take them from: ${pounds(deduct)} for the best option. Profit this year so far is ${pounds(s.profit_ytd)}. If there is a loss, the saving is carried back a year or forward, not lost.`, cells: [name('Profit needed'), pounds(deduct), s.profit_ytd >= deduct ? <Pill tone="green">Covered</Pill> : <Pill tone="amber">Not yet</Pill>] },
                { key: 'home', title: '£6 a week each, tax free, for people on payroll who work from home under an agreed arrangement.', cells: [name('Home working'), `${pounds(624)} tax free`, 'With payroll'] },
                { key: 'gift', title: 'Gifts up to £50 each, £300 a year for each director. Not cash, and not a reward for work.', cells: [name('Small gifts'), `${pounds(600)} tax free`, 'Any time'] },
                { key: 'shares', title: `Dividends are split by shares, now ${people.map((p) => `${p.shares}%`).join(' / ')}. Once married, shares can move between you with no tax.${after && movedSaves > 1 ? ` At ${after.join(' / ')} it saves ${pounds(movedSaves)} a year once the loan is used up and dividends take over, and less before then. Keeping 5% matters for tax if the company is sold. It is a real change of ownership, so both of you should take advice first.` : ''}`, cells: [name('Move shares'), movedSaves > 1 ? `${pounds(movedSaves)} a year` : 'Nothing now', 'After wedding'] },
                { key: 'pension', title: 'A company pension payment saves 19p of company tax for each £1 and no personal tax. The money is locked until pension age.', cells: [name('Pension'), '19p in the £1', 'Any time'] },
              ]} />
          </div>
        </>
      )}
    </div>
  )
}
