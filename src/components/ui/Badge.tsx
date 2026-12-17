import type { ImageStatus } from '@/types'

const styles: Record<ImageStatus, string> = {
  pending: 'bg-paper-200 text-ink-700 border-paper-300',
  processing: 'bg-amber-50 text-amber-800 border-amber-200',
  ready: 'bg-sky-50 text-sky-800 border-sky-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  error: 'bg-rose-50 text-rose-700 border-rose-200',
}

const labels: Record<ImageStatus, string> = {
  pending: 'Pending',
  processing: 'Processing',
  ready: 'Ready for review',
  approved: 'Approved',
  error: 'Error',
}

export function StatusBadge({ status }: { status: ImageStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${styles[status]}`}>
      {status === 'processing' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
      {status === 'approved' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
      {status === 'error' && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
      {status === 'ready' && <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />}
      {status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-ink-600/40" />}
      {labels[status]}
    </span>
  )
}
