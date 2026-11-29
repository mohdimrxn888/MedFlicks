import { ChevronDown } from 'lucide-react'
import type { JobRole } from '../lib/roles'

export function RoleScope({ role }: { role: JobRole }) {
  return (
    <details className="group mb-6 rounded-xl border border-line bg-panel/60 print:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
        What this role covers
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <ul className="grid gap-x-6 gap-y-1.5 px-4 pb-4 text-sm text-muted sm:grid-cols-2">
        {role.duties.map((d) => (
          <li key={d} className="flex gap-2">
            <span className="mt-2 size-1 shrink-0 rounded-full" style={{ background: role.color }} />
            {d}
          </li>
        ))}
      </ul>
    </details>
  )
}
