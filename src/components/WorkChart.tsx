import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { buckets as makeBuckets, inRange, type Range } from '../lib/dates'
import type { WorkItem } from '../lib/metrics'
import { JOB_ROLES, type RoleKey } from '../lib/roles'
import { cx, RoleDot } from './ui'

const M = { top: 18, right: 8, bottom: 26, left: 34 }
const H = 220
const GAP = 2
const BAR_MAX = 24

function niceMax(v: number): { max: number; step: number } {
  if (v <= 4) return { max: 4, step: 1 }
  const raw = v / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag
  return { max: Math.ceil(v / step) * step, step }
}

function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h, w / 2)
  return `M${x},${y + h}L${x},${y + rr}Q${x},${y} ${x + rr},${y}L${x + w - rr},${y}Q${x + w},${y} ${x + w},${y + rr}L${x + w},${y + h}Z`
}

export function WorkChart({ items, mode, anchor, selected }: { items: WorkItem[]; mode: 'week' | 'month'; anchor: Date; selected: Range }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const n = mode === 'week' ? (width < 520 ? 8 : 12) : width < 520 ? 6 : 12
  const data = useMemo(() => {
    return makeBuckets(mode, n, anchor).map((b) => {
      const counts: Record<RoleKey, number> = { amb: 0, growth: 0, orig: 0 }
      for (const it of items) if (inRange(it.date, b)) counts[it.role]++
      return { ...b, counts, total: counts.amb + counts.growth + counts.orig, isSelected: b.start === selected.start }
    })
  }, [items, mode, n, anchor, selected.start])

  const { max, step } = niceMax(Math.max(1, ...data.map((d) => d.total)))
  const plotW = width - M.left - M.right
  const plotH = H - M.top - M.bottom
  const band = plotW / data.length
  const barW = Math.min(BAR_MAX, band * 0.55)
  const y = (v: number) => (v / max) * plotH
  const ticks: number[] = []
  for (let t = 0; t <= max + 1e-9; t += step) ticks.push(Math.round(t * 100) / 100)

  const h = hover != null ? data[hover] : null

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Legend">
          {JOB_ROLES.map((r) => (
            <span key={r.key} className="inline-flex items-center gap-1.5 text-xs text-muted">
              <span className="inline-block size-2.5 rounded-[3px]" style={{ background: r.color }} />
              {r.short}
            </span>
          ))}
        </div>
        <div className="flex rounded-md border border-line-strong p-0.5 text-[11px]">
          {(['Chart', 'Table'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setAsTable(v === 'Table')}
              className={cx('cursor-pointer rounded px-2 py-0.5 font-medium', (v === 'Table') === asTable ? 'bg-raised text-fg' : 'text-faint hover:text-fg')}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div ref={wrap} className={cx('relative', asTable && 'hidden')}>
        <svg width={width} height={H} role="img" aria-label={`Work logged per ${mode}, stacked by role`} className="block overflow-visible">
          <g transform={`translate(${M.left},${M.top})`}>
            {ticks.map((t) => (
              <g key={t} transform={`translate(0,${plotH - y(t)})`}>
                <line x1={0} x2={plotW} stroke={t === 0 ? 'var(--color-axis)' : 'var(--color-grid)'} strokeWidth={1} shapeRendering="crispEdges" />
                <text x={-8} dy="0.32em" textAnchor="end" className="fill-faint text-[10px] tabular">
                  {t}
                </text>
              </g>
            ))}

            {data.map((d, i) => {
              const cx0 = i * band + band / 2
              const x = cx0 - barW / 2
              let acc = 0
              const segs = JOB_ROLES.map((r) => ({ r, v: d.counts[r.key] })).filter((s) => s.v > 0)
              const dim = hover != null && hover !== i
              return (
                <g key={d.start} opacity={dim ? 0.45 : 1} style={{ transition: 'opacity 120ms' }}>
                  {d.isSelected && <rect x={i * band + 2} y={-M.top + 4} width={band - 4} height={plotH + M.top - 4} rx={6} style={{ fill: "var(--color-tint)" }} opacity={0.05} />}
                  {segs.map((s, k) => {
                    const hRaw = y(s.v)
                    const yTop = plotH - acc - hRaw
                    acc += hRaw
                    const isTop = k === segs.length - 1
                    const gapBelow = k > 0 ? GAP : 0
                    const hh = Math.max(1, hRaw - gapBelow)
                    return isTop ? (
                      <path key={s.r.key} d={topRounded(x, yTop, barW, hh, 4)} fill={s.r.color} />
                    ) : (
                      <rect key={s.r.key} x={x} y={yTop} width={barW} height={hh} fill={s.r.color} />
                    )
                  })}
                  {d.isSelected && d.total > 0 && (
                    <text x={cx0} y={plotH - y(d.total) - 6} textAnchor="middle" className="fill-fg text-[11px] font-semibold tabular">
                      {d.total}
                    </text>
                  )}
                  <text x={cx0} y={plotH + 17} textAnchor="middle" className={cx('text-[10px]', d.isSelected ? 'fill-fg font-medium' : 'fill-faint')}>
                    {d.label}
                  </text>
                  <rect
                    x={i * band}
                    y={-M.top}
                    width={band}
                    height={plotH + M.top + M.bottom}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${d.longLabel}: ${d.total} items`}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="cursor-default outline-none"
                  />
                </g>
              )
            })}
          </g>
        </svg>

        {h && hover != null && (
          <div
            className="pointer-events-none absolute z-10 w-48 rounded-lg border border-line-strong bg-raised px-3 py-2.5 text-xs shadow-xl shadow-black/25"
            style={{
              left: Math.min(Math.max(0, M.left + hover * band + band / 2 - 96), width - 192),
              top: Math.max(0, M.top + plotH - y(h.total) - 112),
            }}
          >
            <div className="mb-1.5 font-medium text-fg">{h.longLabel}</div>
            {JOB_ROLES.map((r) => (
              <div key={r.key} className="flex items-center justify-between gap-3 py-0.5">
                <span className="flex items-center gap-1.5 text-muted">
                  <RoleDot color={r.color} /> {r.short}
                </span>
                <span className="text-fg tabular">{h.counts[r.key]}</span>
              </div>
            ))}
            <div className="mt-1 flex justify-between border-t border-line pt-1.5 text-muted">
              <span>Total</span>
              <span className="font-semibold text-fg tabular">{h.total}</span>
            </div>
          </div>
        )}
      </div>

      {asTable && (
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-faint">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-medium">{mode === 'week' ? 'Week' : 'Month'}</th>
                {JOB_ROLES.map((r) => (
                  <th key={r.key} className="px-3 py-2 text-right font-medium">
                    {r.short}
                  </th>
                ))}
                <th className="py-2 pl-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {[...data].reverse().map((d) => (
                <tr key={d.start} className={cx('border-b border-line/60', d.isSelected && 'bg-tint/[0.04]')}>
                  <td className="py-1.5 pr-3 text-muted">{d.longLabel}</td>
                  {JOB_ROLES.map((r) => (
                    <td key={r.key} className="px-3 py-1.5 text-right text-fg">
                      {d.counts[r.key]}
                    </td>
                  ))}
                  <td className="py-1.5 pl-3 text-right font-medium text-fg">{d.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
