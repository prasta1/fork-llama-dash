import { StatusDot } from '../../components/StatusDot'
import { cn } from '../../lib/cn'
import type { ApiFleetResponse } from '../../lib/schemas/fleet'

type Props = {
  fleet: ApiFleetResponse | undefined
  /** Gateway error rate (percent, 1m window) from /api/requests/stats. */
  errorRate: number | undefined
}

/**
 * One-line fleet verdict. Tone is driven by state only: err when a host is
 * unreachable, warn when gateway requests are failing, ok otherwise.
 */
export function DashboardVerdict({ fleet, errorRate }: Props) {
  if (!fleet) {
    return (
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 font-mono text-xs text-fg-dim">
        <StatusDot tone="idle" />
        <span>checking fleet…</span>
      </div>
    )
  }

  const hosts = fleet.hosts
  const down = hosts.filter((h) => !h.health.reachable)
  const loaded = hosts.reduce((n, h) => n + h.running.filter((r) => r.state === 'ready').length, 0)
  const erroring = errorRate != null && errorRate > 0
  const tone = down.length > 0 ? 'err' : erroring ? 'warn' : 'ok'

  const headline =
    hosts.length === 0
      ? 'No hosts observed'
      : down.length > 0
        ? `${down.map((h) => h.label).join(', ')} unreachable`
        : hosts.length === 1
          ? 'Host up'
          : `All ${hosts.length} hosts up`

  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 font-mono text-xs',
        down.length > 0 ? 'border-err/30 bg-err/10' : 'border-border',
      )}
    >
      <StatusDot tone={tone} live={tone === 'ok'} />
      <span className="font-medium text-fg">{headline}</span>
      {down.length > 0 ? (
        <span className="text-fg-muted">
          {hosts.length - down.length} of {hosts.length} up
        </span>
      ) : null}
      <span className="text-fg-muted">
        <span className="tabular-nums text-fg">{loaded}</span> loaded
      </span>
      {errorRate != null ? (
        <span className={cn('text-fg-muted', erroring && 'text-warn')}>
          <span className="tabular-nums">{errorRate.toFixed(1)}%</span> gateway errors · 1m
        </span>
      ) : null}
    </div>
  )
}
