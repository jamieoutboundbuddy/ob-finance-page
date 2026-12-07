/**
 * Look + small parts, copied from the dashboard's Clients page kit (src/components/new-ux/client-desk/shared.tsx) so
 * the private page reads the same: only the pieces the Finance page uses.
 */
import React, { useState } from 'react'

export const C = { ink: '#061522', muted: '#5c6a75', faint: '#8b97a1', line: '#dde5ec', row: '#eef2f6', p2: '#E8EFF5', paper: '#F4F7FA', deep: '#2b7cb8', red: '#b42318', redBg: '#fbeae7', green: '#126658', greenBg: '#e3f1ee', violet: '#5b4bb7', violetBg: '#efedfa', blueBg: '#e6f0f8', amber: '#9a5b00', amberBg: '#fdf1dc' }
export const FONT = "Sora, 'Helvetica Neue', Arial, sans-serif"

export const card: React.CSSProperties = { background: '#fff', border: `1px solid ${C.line}`, borderRadius: 12, padding: '16px 20px' }
export const h2: React.CSSProperties = { margin: 0, fontSize: 14, fontWeight: 600, color: C.ink }
/** Buttons share one size: 32px high and at least 88px wide. */
export const btn = (primary = false): React.CSSProperties => ({
  height: 32, minWidth: 88, padding: '0 12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', borderRadius: 8, fontFamily: 'inherit', fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
  border: primary ? 0 : `1px solid ${C.line}`, background: primary ? C.ink : '#fff', color: primary ? '#fff' : C.ink,
})
export const input: React.CSSProperties = { height: 34, padding: '0 10px', border: `1px solid ${C.line}`, borderRadius: 8, fontFamily: 'inherit', fontSize: 13, color: C.ink, background: '#fff', width: '100%', boxSizing: 'border-box' }

export function Pill({ tone, dot = false, children }: { tone: 'red' | 'amber' | 'green' | 'blue' | 'violet' | 'grey'; dot?: boolean; children: React.ReactNode }) {
  const map = { red: [C.redBg, C.red], amber: [C.amberBg, C.amber], green: [C.greenBg, C.green], blue: [C.blueBg, C.deep], violet: [C.violetBg, C.violet], grey: [C.row, C.muted] } as const
  const [bg, fg] = map[tone]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: bg, color: fg, whiteSpace: 'nowrap' }}>
      {dot && <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: fg, flex: 'none' }} />}
      {children}
    </span>
  )
}

export function fmtDate(iso: string | null | undefined, withYear = false) {
  if (!iso) return 'No date'
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear || d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })
}

/** "Source" button + panel: where the data comes from and how it is updated. */
export function SourceButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open}
      style={{ height: 26, padding: '0 9px', borderRadius: 6, border: `1px solid ${C.line}`, background: open ? C.p2 : '#fff', color: C.muted, fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}>
      ⓘ Source
    </button>
  )
}
export function SourcePanel({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: C.paper, display: 'grid', gridTemplateColumns: '110px minmax(0, 1fr)', gap: '6px 12px', fontSize: 12 }}>
      {rows.map(([k, v]) => (
        <React.Fragment key={k}>
          <span style={{ color: C.muted, fontWeight: 600 }}>{k}</span>
          <span style={{ color: C.ink }}>{v}</span>
        </React.Fragment>
      ))}
    </div>
  )
}
export function useToggle(initial = false) { const [on, set] = useState(initial); return [on, () => set((v) => !v)] as const }

export function CardHead({ title, right }: { title: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
      <h2 style={h2}>{title}</h2>
      {right && <div style={{ display: 'flex', gap: 6, alignItems: 'center', minWidth: 0 }}>{right}</div>}
    </div>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: '24px 16px', textAlign: 'center', color: C.faint, fontSize: 13, border: `1px dashed ${C.line}`, borderRadius: 10 }}>{children}</div>
}
