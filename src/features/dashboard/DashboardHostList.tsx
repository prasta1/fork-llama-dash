import { Link } from '@tanstack/react-router'
import { StatusDot } from '../../components/StatusDot'
import type { ApiFleetHost } from '../../lib/schemas/fleet'

/** One row per observed llama-swap host: reachability, ready/total models, latency. */
export function DashboardHostList({ hosts }: { hosts: ApiFleetHost[] }) {
  return (
    <ul className="m-0 grid list-none gap-3 border-b border-border p-0 pb-4">
      {hosts.map((host) => {
        const reachable = host.health.reachable
        const ready = host.running.filter((r) => r.state === 'ready').length
        return (
          <li key={host.id} className="grid gap-0.5">
            <div className="flex items-center gap-2">
              <StatusDot tone={reachable ? 'ok' : 'err'} live={reachable} />
              <span className="truncate font-mono text-[12px] font-medium text-fg">{host.label}</span>
              <span className="ml-auto shrink-0 font-mono text-[11px] tabular-nums text-fg-muted">
                {reachable ? `${ready}/${host.models.length} ready` : 'unreachable'}
              </span>
            </div>
            <div className="truncate pl-4 font-mono text-[11px] text-fg-dim" title={host.upstreamHost}>
              {host.upstreamHost}
              {reachable && host.health.latencyMs != null ? ` · ${host.health.latencyMs}ms` : ''}
            </div>
          </li>
        )
      })}
      <li className="pl-4 font-mono text-[11px]">
        <Link to="/fleet" className="text-fg-dim hover:text-fg">
          fleet details →
        </Link>
      </li>
    </ul>
  )
}
