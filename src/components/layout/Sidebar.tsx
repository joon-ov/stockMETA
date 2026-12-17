import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Images,
  FileText,
  FileOutput,
  Settings,
  Sparkles,
} from 'lucide-react'
import type { ImageItem } from '@/types'

interface SidebarProps {
  images: ImageItem[]
  collapsed: boolean
  onToggle: () => void
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/library', label: 'Image Library', icon: Images },
  { to: '/editor', label: 'Metadata Editor', icon: FileText },
  { to: '/export', label: 'CSV Export', icon: FileOutput },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ images, collapsed, onToggle }: SidebarProps) {
  const pendingCount = images.filter((i) => i.status === 'pending' || i.status === 'processing').length
  const readyCount = images.filter((i) => i.status === 'ready' || i.status === 'approved').length

  return (
    <aside
      className={`sticky top-0 self-start shrink-0 h-screen overflow-y-auto overflow-x-hidden bg-ink-950 text-white flex flex-col border-r border-white/5 transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[76px]' : 'w-[260px]'
      }`}
    >
      <div className={`pt-6 pb-5 border-b border-white/10 ${collapsed ? 'px-4' : 'px-6'}`}>
        <button
          onClick={onToggle}
          className={`group flex items-center w-full rounded-xl transition-colors ${
            collapsed ? 'justify-center' : 'gap-3'
          } hover:bg-white/5 ${collapsed ? 'p-1' : 'p-1 -m-1'}`}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-600/20 shrink-0 group-hover:bg-brand-500 transition-colors">
            <Sparkles size={18} className="text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0 text-left">
              <div className="font-semibold text-[15px] tracking-tight leading-none text-white">StockMeta</div>
              <div className="text-[11px] text-white/45 mt-1 tracking-wide truncate">Adobe Stock metadata</div>
            </div>
          )}
        </button>
      </div>

      <nav className={`flex-1 py-5 space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}>
        {!collapsed && (
          <div className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-white/35">
            Workspace
          </div>
        )}
        {navItems.map((item) => {
          const Icon = item.icon
          const badge =
            item.to === '/library' ? pendingCount :
            item.to === '/export' ? readyCount : 0
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-white/65 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative shrink-0">
                    <Icon
                      size={18}
                      className={isActive ? 'text-brand-400' : 'text-white/45 group-hover:text-white/75'}
                    />
                    {collapsed && badge > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-600 text-white text-[9px] font-semibold flex items-center justify-center leading-none">
                        {badge}
                      </span>
                    )}
                  </div>
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge > 0 && (
                        <span className={`min-w-[20px] px-1.5 h-5 rounded-full text-[10px] font-semibold flex items-center justify-center ${
                          isActive ? 'bg-brand-600 text-white' : 'bg-white/10 text-white/70'
                        }`}>
                          {badge}
                        </span>
                      )}
                    </>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className={`${collapsed ? 'p-2 mx-2 mb-2' : 'p-4 m-3 mt-0'} rounded-xl bg-white/5 border border-white/5`}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-2 py-1" title="Local AI: qwen2.5vl:7b (Mocked)">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[9px] font-semibold tracking-wide text-white/45 uppercase">AI</span>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-medium text-white/55">Local AI</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Mocked
              </span>
            </div>
            <div className="text-xs text-white/80 font-medium">qwen2.5vl:7b</div>
            <div className="text-[11px] text-white/40 mt-0.5 truncate">http://localhost:11434</div>
          </>
        )}
      </div>
    </aside>
  )
}
