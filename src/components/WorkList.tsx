import { Link } from 'react-router'
import { fmtDay } from '../lib/dates'
import type { WorkItem } from '../lib/metrics'
import { roleOf } from '../lib/roles'
import { RoleDot } from './ui'

export function WorkList({ items, showRole = true }: { items: WorkItem[]; showRole?: boolean }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((it) => {
        const role = roleOf(it.role)
        return (
          <li key={`${it.table}-${it.id}`}>
            <Link to={it.href} className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]">
              {showRole && <RoleDot color={role.color} className="mt-1.5" />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[11px] font-medium tracking-wide text-faint uppercase">{it.kind}</span>
                </div>
                <div className="line-clamp-2 text-sm text-fg">{it.title}</div>
                {it.meta && <div className="mt-0.5 truncate text-xs text-muted">{it.meta}</div>}
              </div>
              <span className="shrink-0 pt-0.5 text-xs text-faint tabular">{fmtDay(it.date)}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
