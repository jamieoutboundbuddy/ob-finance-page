/**
 * The shape of one finance snapshot, as the private daily job saves it (jobs/finance_snapshot.py). Copied from the
 * dashboard page's types on 7 Dec 2026. Keys added after the first version are optional: an older snapshot lacks them.
 */
export interface FinanceInvoice {
  number: string | null; client: string; amount: number; currency: string; amount_gbp: number
  date: string | null; xero_due: string | null; contract_due: string | null; days_overdue: number; overdue: boolean
}
export interface FinanceDraft { number: string | null; client: string; amount: number; currency: string; amount_gbp: number; date: string | null }
export interface FinancePending { client: string; label: string; amount_gbp: number; note?: string }
export interface FinanceContract { client: string; monthly: number; currency: string; monthly_gbp: number; note?: string; ends?: string | null; notice?: string }
export interface FinanceMonth { month: string | null; team: number; tools: number; total: number }
export interface FinanceTaxItem { label: string; amount: number; due: string | null; kind: 'pay' | 'refund'; basis?: string }
export interface NamedAmount { name: string; balance: number }
/** One month of revenue and profit. net_profit is before corporation tax. complete = false for the month we are in. */
export interface FinancePnlMonth { month: string; revenue: number; cost_of_sales: number; gross_profit: number; overheads: number; net_profit: number; complete: boolean }
/** The last 12 complete months, and the 12 before them when Xero has them. */
export interface FinanceYear {
  from: string | null; to: string | null; revenue: number; gross_profit: number; gross_margin_pct: number | null
  net_profit: number; net_margin_pct: number | null
  prior_revenue: number | null; prior_net_profit: number | null; revenue_growth_pct: number | null
}
export interface FinanceClient {
  client: string; revenue: number; share_pct: number | null; last_invoice: string | null
  status: 'active' | 'paused' | 'ended'; active: boolean; terms?: string
  monthly?: number; currency?: string; monthly_gbp?: number; ends?: string | null; notice?: string
}
export interface FinanceRunway { monthly_burn: number; months: number | null; months_after_tax: number | null; basis?: string }
export interface FinanceBalanceSheet { as_of: string; total_assets: number; total_liabilities: number; net_assets: number; retained_earnings: number; current_year_earnings: number }
export interface FinanceBooks {
  newest_bank_transaction: string | null; lock_date: string | null; vat_filed_through: string | null; accounts_filed_through: string | null
  next_deadlines: { label: string; date: string }[]
}
export interface FinanceOwnerPay {
  since: string; salary_ytd: number; loan_repaid_ytd: number; note?: string
  by_director: { name: string; opening: number; now: number; repaid: number }[]
}

/** Bank balances in Xero at a month end. */
export interface FinanceCashMonth { month: string; date: string; cash: number }
/** One saved point per day, from 6 Dec 2026 on. */
export interface FinanceCashDay { date: string; cash: number; tax_pot?: number | null; tax_owed?: number | null; owed_to_us?: number | null }

/** Money in and out of the bank in one month, moves between our own accounts left out. */
export interface FinanceFlowMonth { month: string; in: number; out: number; net: number; bank: number; complete: boolean; split?: { team: number; tax: number; loans: number; tools: number } }
/** How long the cash lasts if clients leave. Every assumption comes from the private settings file. */
export interface FinanceSafety {
  cash_after_tax: number; monthly_costs: number; core_monthly_costs: number; notice_months: number; director_monthly_pay?: number
  scenarios: { label: string; income: number; costs: number; months: number | null; cut: boolean }[]
  limits: { months: number; amount: number; then: string }[]
  top_contract: string | null; top_contract_pct: number | null
  checks: { label: string; now: string; target: string; ok: boolean; note?: string }[]
  plan: { when: string; do: string }[]
}

/** Who the directors are and what they want to take home: from the private settings file. */
export interface FinanceDirectorPay { monthly_take_home: number; shares_after_wedding?: number[]; people: { name: string; shares: number; other_pay?: 'none' | 'basic' | 'higher' }[] }

export interface FinanceSnapshot {
  as_of: string
  cash: { accounts: NamedAmount[]; total: number }
  pots: NamedAmount[] | null
  tax_pot: number | null
  receivables: { invoices: FinanceInvoice[]; total_gbp: number; overdue_gbp: number }
  drafts: FinanceDraft[]
  pending: FinancePending[]
  contracts: FinanceContract[]
  contracted_monthly_gbp: number
  costs: { months: FinanceMonth[]; last_full_month: FinanceMonth }
  breakeven: { needed: number; contracted: number; gap: number }
  tax: { items: FinanceTaxItem[]; net_owed: number }
  loans: NamedAmount[]
  profit_ytd: number
  xero_newest_bank_transaction: string | null
  pnl_months?: FinancePnlMonth[]
  ttm?: FinanceYear
  clients_12m?: FinanceClient[]
  clients_12m_total?: number
  clients_months?: { month: string; clients: { client: string; revenue: number }[] }[]
  top_client?: string | null
  top_client_share_pct?: number | null
  active_clients?: number
  runway?: FinanceRunway
  balance_sheet?: FinanceBalanceSheet
  books?: FinanceBooks
  owner_pay?: FinanceOwnerPay
  cash_months?: FinanceCashMonth[]
  cash_daily?: FinanceCashDay[]
  cash_flow?: FinanceFlowMonth[]
  years?: { label: string; status: string; revenue: number; gross_profit: number; net_profit: number; tax: number; cash: number; net_assets: number; note?: string }[]
  safety?: FinanceSafety | null
  director_pay?: FinanceDirectorPay | null
  notes?: string[]
}
