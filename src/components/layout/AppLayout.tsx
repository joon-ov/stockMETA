import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Bell, FolderUp } from 'lucide-react'
import type { ImageItem } from '@/types'

interface AppLayoutProps {
  images: ImageItem[]
  busyMessage?: string | null
  onImportImages: () => void
  onImportFolder: () => void
}

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Dashboard', subtitle: 'Overview of your metadata workflow' },
  '/library': { title: 'Image Library', subtitle: 'Browse and manage imported images' },
  '/editor': { title: 'Metadata Editor', subtitle: 'Review and refine AI-generated metadata' },
  '/export': { title: 'CSV Export', subtitle: 'Validate and export Adobe Stock metadata' },
  '/settings': { title: 'Settings', subtitle: 'Configure Ollama and application preferences' },
}

export function AppLayout({ images, busyMessage, onImportImages }: AppLayoutProps) {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const meta = pageTitles[location.pathname] ?? pageTitles['/']
  const processing = images.filter((i) => i.status === 'processing').length

  return (
    <div className="min-h-screen bg-paper-100 flex">
      <Sidebar
        images={images}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((v) => !v)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[72px] bg-paper-100/80 backdrop-blur-sm border-b border-paper-300/70 px-8 flex items-center justify-between sticky top-0 z-20">
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-ink-900 leading-tight">{meta.title}</h1>
            <p className="text-[13px] text-ink-600 mt-0.5">{meta.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            {(processing > 0 || busyMessage) && (
              <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium mr-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                {busyMessage || `Processing ${processing} image${processing > 1 ? 's' : ''}`}
              </div>
            )}
            <button
              onClick={onImportImages}
              className="btn-primary"
              title="Import images"
            >
              <FolderUp size={16} />
              <span>Import images</span>
            </button>
            <button className="btn-ghost relative px-2.5" aria-label="Notifications">
              <Bell size={18} />
              <span className="absolute top-1.5 right-2 w-2 h-2 bg-brand-500 rounded-full ring-2 ring-paper-100" />
            </button>
            <div
              className="w-8 h-8 rounded-full bg-ink-900 text-white flex items-center justify-center text-xs font-semibold ml-1"
              title="Local workspace"
            >
              SM
            </div>
          </div>
        </header>
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
