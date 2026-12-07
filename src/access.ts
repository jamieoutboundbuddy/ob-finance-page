/**
 * Getting in, and the one call that fetches the figures.
 * Each person (Jamie, Darcy) has a personal key: 64 random characters. The private database stores only its hash and
 * hands back the newest snapshot when the key matches (function finance_read). There are no accounts or passwords.
 * The key is kept in this browser (localStorage) after the first visit, and "Sign out" removes it.
 * VITE_FIN_ANON_KEY is the database's public browser key: on its own it opens nothing.
 */
import type { FinanceSnapshot } from './types'

const STORE = 'ob-finance-key'
const URL_BASE = import.meta.env.VITE_FIN_URL
const ANON = import.meta.env.VITE_FIN_ANON_KEY

export type ReadResult =
  | { state: 'ok'; who: string; takenAt: string | null; snapshot: FinanceSnapshot | null }
  | { state: 'refused' }

export async function readFinance(key: string): Promise<ReadResult> {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/finance_read`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_key: key }),
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  })
  if (!r.ok) throw new Error(`The finance database answered ${r.status}`)
  const d = await r.json()
  if (!d || d.ok !== true) return { state: 'refused' }
  return { state: 'ok', who: String(d.who || ''), takenAt: d.taken_at || null, snapshot: (d.snapshot as FinanceSnapshot) || null }
}

export function savedKey(): string | null {
  try { return window.localStorage.getItem(STORE) } catch { return null }
}
export function saveKey(key: string) {
  try { window.localStorage.setItem(STORE, key) } catch { /* private window: the key lasts for this visit only */ }
}
export function forgetKey() {
  try { window.localStorage.removeItem(STORE) } catch { /* nothing stored */ }
}

/** A key that arrived after "#k=" in the address. It is taken out of the address bar straight away. */
export function takeKeyFromAddress(): string | null {
  const m = /[#&]k=([^&]+)/.exec(window.location.hash || '')
  if (!m) return null
  try { window.history.replaceState(null, '', window.location.pathname + window.location.search) } catch { window.location.hash = '' }
  try { return decodeURIComponent(m[1]).trim() } catch { return m[1].trim() }
}
