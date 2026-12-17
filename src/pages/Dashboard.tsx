import { useNavigate } from 'react-router-dom'
import {
  Images,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  FileOutput,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { ImageItem } from '@/types'
import { StatusBadge } from '@/components/ui/Badge'

interface DashboardProps {
  images: ImageItem[]
  onSelectImage: (id: string) => void
}

export function Dashboard({ images, onSelectImage }: DashboardProps) {
  const navigate = useNavigate()

  const total = images.length
  const pending = images.filter((i) => i.status === 'pending').length
  const processing = images.filter((i) => i.status === 'processing').length
  const ready = images.filter((i) => i.status === 'ready').length
  const approved = images.filter((i) => i.status === 'approved').length
  const errors = images.filter((i) => i.status === 'error').length
  const needsAttention = pending + processing + errors
  const exportable = ready + approved
  const completionPct = total === 0 ? 0 : Math.round(((ready + approved) / total) * 100)

  const stats = [
    { label: 'Total images', value: total, icon: Images, color: 'text-ink-900', bg: 'bg-paper-100', note: 'Imported in this session' },
    { label: 'Pending / processing', value: needsAttention, icon: Clock, color: 'text-amber-700', bg: 'bg-amber-50', note: `${pending} pending, ${processing} processing` },
    { label: 'Ready to export', value: exportable, icon: CheckCircle2, color: 'text-emerald-700', bg: 'bg-emerald-50', note: `${approved} approved, ${ready} awaiting review` },
    { label: 'Errors', value: errors, icon: AlertCircle, color: 'text-rose-700', bg: 'bg-rose-50', note: errors > 0 ? 'Needs attention' : 'All clear' },
  ]

  const recent = images.slice(0, 6)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="panel p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[13px] font-medium text-ink-600">{stat.label}</p>
                  <p className="text-3xl font-semibold tracking-tight text-ink-900 mt-2">{stat.value}</p>
                  <p className="text-[12px] text-ink-600/80 mt-2">{stat.note}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                  <Icon size={18} className={stat.color} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 panel">
          <div className="px-6 py-5 border-b border-paper-200 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-ink-900">Recent images</h2>
              <p className="text-[12px] text-ink-600 mt-0.5">Latest imports and their metadata status</p>
            </div>
            <button
              onClick={() => navigate('/library')}
              className="btn-ghost text-brand-700 hover:text-brand-800 hover:bg-brand-50"
            >
              View library <ArrowRight size={15} />
            </button>
          </div>
          <div className="divide-y divide-paper-200">
            {recent.map((img) => (
              <button
                key={img.id}
                onClick={() => {
                  onSelectImage(img.id)
                  navigate('/editor')
                }}
                className="w-full px-6 py-3.5 flex items-center gap-4 hover:bg-paper-50 transition-colors text-left"
              >
                <img
                  src={img.thumbnail}
                  alt={img.filename}
                  className="w-12 h-12 rounded-lg object-cover bg-paper-200 border border-paper-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink-900 truncate">{img.filename}</p>
                  </div>
                  <p className="text-[12px] text-ink-600 truncate mt-0.5">
                    {img.title || (img.status === 'processing' ? 'Analyzing image with qwen2.5vl:7b…' : 'No metadata generated yet')}
                  </p>
                </div>
                <div className="text-[12px] text-ink-600 tabular-nums shrink-0 hidden lg:block">
                  {img.width} × {img.height}
                </div>
                <div className="shrink-0 w-[140px] flex justify-end">
                  <StatusBadge status={img.status} />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="panel p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[15px] font-semibold text-ink-900">Workflow progress</h2>
                <p className="text-[12px] text-ink-600 mt-0.5">Metadata completion across imports</p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center">
                <TrendingUp size={16} className="text-brand-600" />
              </div>
            </div>
            <div className="flex items-end gap-2 mb-3">
              <span className="text-4xl font-semibold tracking-tight text-ink-900">{completionPct}%</span>
              <span className="text-sm text-ink-600 mb-1.5">complete</span>
            </div>
            <div className="h-2.5 bg-paper-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-500 rounded-full transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-700"><span className="w-2 h-2 rounded-full bg-emerald-500" />Approved</span>
                <span className="font-medium text-ink-900 tabular-nums">{approved}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-700"><span className="w-2 h-2 rounded-full bg-sky-500" />Ready for review</span>
                <span className="font-medium text-ink-900 tabular-nums">{ready}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-700"><span className="w-2 h-2 rounded-full bg-amber-500" />Pending / processing</span>
                <span className="font-medium text-ink-900 tabular-nums">{pending + processing}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-700"><span className="w-2 h-2 rounded-full bg-rose-500" />Errors</span>
                <span className="font-medium text-ink-900 tabular-nums">{errors}</span>
              </div>
            </div>
          </div>

          <div className="panel p-6 bg-ink-950 text-white border-ink-950">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-4">
              <Sparkles size={18} className="text-brand-300" />
            </div>
            <h3 className="text-[15px] font-semibold">Ready to export?</h3>
            <p className="text-[13px] text-white/65 mt-1.5 leading-relaxed">
              {exportable > 0
                ? `${exportable} image${exportable === 1 ? '' : 's'} have metadata and can be included in an Adobe Stock CSV.`
                : 'Generate metadata for your imported images to prepare a CSV export.'}
            </p>
            <button
              onClick={() => navigate('/export')}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white text-ink-950 px-4 py-2.5 text-sm font-semibold hover:bg-paper-100 transition"
            >
              <FileOutput size={16} />
              Open CSV export
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
