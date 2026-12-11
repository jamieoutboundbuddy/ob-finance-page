/**
 * Director pay: the same take-home for the household, paid in different ways, and the tax each way costs.
 * Rates are the published UK ones for 2026-27 and 2027-28 (HMRC, Budget 2026 annex A), checked 11 Dec 2026. Salaries
 * here never go above the personal allowance, so no employee National Insurance is due. Names, shares and loan balances
 * come from the private snapshot, never from this file.
 */
export const RATES = { allowance: 12570, employerNiFrom: 5000, employerNi: 0.15, corporationTax: 0.19, dividendFree: 500, dividendBasic: 0.1075, dividendHigher: 0.3575, basic: 0.2, higher: 0.4 }
/** Just over the point where employer National Insurance starts, so a second director unlocks the Employment Allowance. */
export const SMALL_SALARY = 5100

export type OtherPay = 'none' | 'basic' | 'higher'
export interface Person { name: string; shares: number; other: OtherPay }
export interface PayOption {
  label: string; salaries: number[]; loan: number; dividends: number
  takeHome: number; personalTax: number; employerNi: number; companyTaxSaved: number; netTax: number; loanLeft: number
}

const rate = (o: OtherPay) => (o === 'higher' ? RATES.higher : RATES.basic)

export function employerNi(salaries: number[]): number {
  const due = salaries.map((s) => Math.max(0, s - RATES.employerNiFrom) * RATES.employerNi)
  // Employment Allowance (up to 10,500) covers it all once two people are paid above the threshold. One director alone cannot claim it.
  return due.filter((d) => d > 0).length >= 2 ? 0 : due.reduce((a, b) => a + b, 0)
}
const salaryTax = (s: number, o: OtherPay) => (o === 'none' ? 0 : s * rate(o))
function dividendTax(p: Person, salary: number, dividend: number): number {
  const free = (p.other === 'none' ? Math.max(0, RATES.allowance - salary) : 0) + RATES.dividendFree
  return Math.max(0, dividend - free) * (p.other === 'higher' ? RATES.dividendHigher : RATES.dividendBasic)
}

/** One way of paying the household: salaries first, then the loan, then dividends split by shares until the target is met. */
export function payOption(label: string, people: Person[], want: number[], jar: number, target: number, useLoan = true): PayOption {
  const keep = (k: number) => want.reduce((a, s, i) => a + k * s - salaryTax(k * s, people[i].other), 0)
  const k = keep(1) > target && keep(1) > 0 ? target / keep(1) : 1     // never pay more than was asked for
  const salaries = want.map((s) => k * s)
  const net = keep(k)
  const loan = useLoan ? Math.min(jar, Math.max(0, target - net)) : 0
  const need = Math.max(0, target - net - loan)
  const shares = people.reduce((a, p) => a + p.shares, 0) || 1
  const split = (d: number) => people.map((p) => (d * p.shares) / shares)
  const dTax = (d: number) => split(d).reduce((a, x, i) => a + dividendTax(people[i], salaries[i], x), 0)
  let lo = 0, hi = need * 3
  for (let n = 0; n < 60; n++) { const mid = (lo + hi) / 2; if (mid - dTax(mid) < need) lo = mid; else hi = mid }
  const dividends = need > 0 ? hi : 0
  const ni = employerNi(salaries)
  const personalTax = salaries.reduce((a, s, i) => a + salaryTax(s, people[i].other), 0) + dTax(dividends)
  const companyTaxSaved = RATES.corporationTax * (salaries.reduce((a, b) => a + b, 0) + ni)
  return { label, salaries, loan, dividends, takeHome: net + loan + dividends - dTax(dividends), personalTax, employerNi: ni, companyTaxSaved, netTax: personalTax + ni - companyTaxSaved, loanLeft: jar - loan }
}

/** Every option for a full tax year, the cheapest first. */
export function payOptions(people: Person[], jar: number, target: number): PayOption[] {
  const [a, b] = people
  const full = RATES.allowance
  const out = [
    payOption('Loan, then dividends', people, [0, 0], jar, target),
    payOption('Dividends only', people, [0, 0], jar, target, false),
    payOption(`${a.name} salary, then loan`, people, [full, 0], jar, target),
    payOption(`${b.name} salary, then loan`, people, [0, full], jar, target),
    payOption('Both salaries, then loan', people, [full, full], jar, target),
  ]
  if (b.other !== 'none') out.push(payOption(`${a.name} full salary, ${b.name} small, then loan`, people, [full, SMALL_SALARY], jar, target))
  return out.sort((x, y) => x.netTax - y.netTax || y.loanLeft - x.loanLeft)
}

/** Monthly pay from next month to the end of this tax year (March payday). Split evenly when neither has other pay: that keeps both under the National Insurance start. */
export function thisYear(people: Person[], jar: number, monthly: number, today: Date): { months: number; salaries: number[]; loan: number } {
  const m = today.getUTCMonth()                              // 0 = January
  const months = m >= 3 ? 14 - m : 2 - m                     // paydays left after this month, up to and including March
  if (months <= 0) return { months: 0, salaries: [0, 0], loan: Math.min(jar, monthly) }
  const cap = RATES.allowance / months
  const both = people.every((p) => p.other === 'none')
  const salaries = both ? people.map(() => Math.min(cap, monthly / people.length)) : people.map((p) => (p.other === 'none' ? Math.min(cap, monthly) : 0))
  return { months, salaries, loan: Math.min(jar / months, Math.max(0, monthly - salaries.reduce((x, y) => x + y, 0))) }
}
