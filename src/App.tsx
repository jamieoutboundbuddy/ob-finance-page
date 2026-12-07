/**
 * OutboundBuddy Finance, the private page. Jamie, 7 Dec 2026: the finance figures show what people are paid, so the
 * page left the shared dashboard and has its own way in, for Jamie and Darcy only.
 * This file: the slim top bar, getting in with a personal key (src/access.ts), and the loading / refused / error
 * states. The page itself is FinancePage.tsx.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import FinancePage from './FinancePage'
import { C, FONT, btn, card, input } from './shared'
import { forgetKey, readFinance, saveKey, savedKey, takeKeyFromAddress } from './access'
import type { FinanceSnapshot } from './types'

type View =
  | { at: 'checking' }
  | { at: 'ask'; message?: string }
  | { at: 'error'; message: string; key: string }
  | { at: 'in'; who: string; takenAt: string | null; snapshot: FinanceSnapshot | null }

function TopBar({ who, onSignOut }: { who?: string; onSignOut?: () => void }) {
  return (
    <header style={{ height: 52, background: C.ink, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '0 16px', boxSizing: 'border-box', fontFamily: FONT }}>
      <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>OutboundBuddy Finance</span>
      {who ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span title={`Signed in as ${who}`} style={{ fontSize: 12, color: 'rgba(242,246,249,0.72)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}><span className="who-long">Signed in as </span>{who}</span>
          <button type="button" onClick={onSignOut}
            style={{ height: 30, padding: '0 12px', borderRadius: 8, border: '1px solid rgba(242,246,249,0.3)', background: 'transparent', color: '#fff', fontFamily: 'inherit', fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            Sign out
          </button>
        </span>
      ) : null}
    </header>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main style={{ minHeight: 'calc(100vh - 52px)', background: C.paper, fontFamily: FONT, color: C.ink, padding: '48px 16px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 420, margin: '0 auto' }}>{children}</div>
    </main>
  )
}

export default function App() {
  const [view, setView] = useState<View>({ at: 'checking' })
  const [typed, setTyped] = useState('')
  const started = useRef(false)

  const open = useCallback(async (key: string, fromField: boolean) => {
    setView({ at: 'checking' })
    try {
      const r = await readFinance(key)
      if (r.state === 'refused') {
        forgetKey()
        setView({ at: 'ask', message: 'That key is not recognised.' })
        return
      }
      saveKey(key)
      if (fromField) setTyped('')
      setView({ at: 'in', who: r.who, takenAt: r.takenAt, snapshot: r.snapshot })
    } catch (e) {
      setView({ at: 'error', message: e instanceof Error ? e.message : String(e), key })
    }
  }, [])

  useEffect(() => {
    if (started.current) return
    started.current = true
    const key = takeKeyFromAddress() || savedKey()
    if (key) void open(key, false)
    else setView({ at: 'ask' })
  }, [open])

  const signOut = () => { forgetKey(); setTyped(''); setView({ at: 'ask' }) }

  if (view.at === 'in') {
    return (
      <>
        <TopBar who={view.who} onSignOut={signOut} />
        <FinancePage snapshot={view.snapshot} checkedAt={view.takenAt} />
      </>
    )
  }
  return (
    <>
      <TopBar />
      <Shell>
        {view.at === 'checking' && <p role="status" style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>Checking…</p>}
        {view.at === 'error' && (
          <section style={card}>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Could not load finance</h1>
            <p role="alert" style={{ margin: '8px 0 14px', fontSize: 13, color: C.red }}>{view.message}. Your key was not rejected: this is a connection problem.</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" style={btn(true)} onClick={() => void open(view.key, false)}>Retry</button>
              <button type="button" style={btn()} onClick={signOut}>Sign out</button>
            </div>
          </section>
        )}
        {view.at === 'ask' && (
          <form style={card} onSubmit={(e) => { e.preventDefault(); const k = typed.trim(); if (k) void open(k, true) }}>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Finance is private</h1>
            <p style={{ margin: '6px 0 14px', fontSize: 13, color: C.muted }}>Paste your personal key to open it. This browser will remember it until you sign out.</p>
            <label htmlFor="key" style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: C.muted, marginBottom: 4 }}>Personal key</label>
            <input id="key" name="finance-key" type="password" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
              value={typed} onChange={(e) => setTyped(e.target.value)} style={input} aria-describedby={view.message ? 'key-msg' : undefined} />
            {view.message && <p id="key-msg" role="alert" style={{ margin: '8px 0 0', fontSize: 12.5, color: C.red }}>{view.message}</p>}
            <button type="submit" disabled={!typed.trim()} style={{ ...btn(true), marginTop: 14, opacity: typed.trim() ? 1 : 0.5, cursor: typed.trim() ? 'pointer' : 'default' }}>Open</button>
          </form>
        )}
      </Shell>
    </>
  )
}
