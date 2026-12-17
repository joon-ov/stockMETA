import { useState } from 'react'
import {
  Server,
  Cpu,
  Save,
  CheckCircle2,
  AlertCircle,
  Info,
  FolderOpen,
  Shield,
} from 'lucide-react'
import type { AppSettings } from '@/App'
import { MIN_KEYWORDS, MAX_KEYWORDS } from '@/types'
import { getApi } from '@/lib/api'

interface SettingsProps {
  settings: AppSettings
  onSave: (settings: AppSettings) => Promise<void> | void
}

export function Settings({ settings, onSave }: SettingsProps) {
  const [draft, setDraft] = useState<AppSettings>(settings)
  const [saved, setSaved] = useState(false)
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'error'>('idle')
  const [testMessage, setTestMessage] = useState<string | null>(null)

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    await onSave(draft)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  const handleTestConnection = async () => {
    setTestState('testing')
    setTestMessage(null)
    const api = getApi()
    if (!api) {
      // Browser preview fallback
      window.setTimeout(() => {
        const ok = draft.ollamaUrl.includes('11434')
        setTestState(ok ? 'ok' : 'error')
        setTestMessage(ok ? 'Mock connection check passed.' : 'Mock connection check failed.')
      }, 700)
      return
    }
    const result = await api.testOllama(draft.ollamaUrl)
    setTestState(result.ok ? 'ok' : 'error')
    setTestMessage(result.ok ? (result.message || 'Connected.') : (result.error || 'Connection failed.'))
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="panel">
            <div className="px-6 py-5 border-b border-paper-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-paper-100 flex items-center justify-center">
                  <Server size={18} className="text-ink-800" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-900">Ollama connection</h2>
                  <p className="text-[12px] text-ink-600 mt-0.5">Configure the local Ollama instance used for image analysis.</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="label" htmlFor="ollama-url">Ollama URL</label>
                <div className="flex gap-3">
                  <input
                    id="ollama-url"
                    value={draft.ollamaUrl}
                    onChange={(e) => update('ollamaUrl', e.target.value)}
                    placeholder="http://localhost:11434"
                    className="input flex-1"
                  />
                  <button onClick={handleTestConnection} className="btn-secondary shrink-0">
                    {testState === 'testing' ? 'Testing...' : 'Test connection'}
                  </button>
                </div>
                <p className="text-[11px] text-ink-600 mt-1.5">
                  The app connects to your local Ollama server. No cloud API is used.
                </p>
              </div>

              {testState === 'ok' && (
                <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">Connection successful</p>
                    <p className="text-emerald-700 mt-0.5">{testMessage || `Ollama is reachable and ${draft.model} is selected.`}</p>
                  </div>
                </div>
              )}
              {testState === 'error' && (
                <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">Connection failed</p>
                    <p className="text-rose-700 mt-0.5">{testMessage || 'Could not reach Ollama at the provided URL. Make sure Ollama is running.'}</p>
                  </div>
                </div>
              )}

              <div>
                <label className="label" htmlFor="model">Vision model</label>
                <div className="relative">
                  <Cpu size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-600/60" />
                  <select
                    id="model"
                    value={draft.model}
                    onChange={(e) => update('model', e.target.value)}
                    className="input pl-9"
                  >
                    <option value="qwen2.5vl:7b">qwen2.5vl:7b (installed · recommended)</option>
                    <option value="qwen3-vl:8b">qwen3-vl:8b (thinking · slower)</option>
                    <option value="qwen3-vl:4b">qwen3-vl:4b</option>
                    <option value="gemma3:4b">gemma3:4b</option>
                    <option value="llava:13b">llava:13b</option>
                  </select>
                </div>
                <p className="text-[11px] text-ink-600 mt-1.5">
                  The app uses the already-installed Ollama model by default. Model downloads are not managed in this UI.
                </p>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="px-6 py-5 border-b border-paper-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-paper-100 flex items-center justify-center">
                  <FolderOpen size={18} className="text-ink-800" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-900">Metadata preferences</h2>
                  <p className="text-[12px] text-ink-600 mt-0.5">Control how metadata is generated and validated.</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <label className="flex items-start justify-between gap-6 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-ink-900">Auto-generate on import</p>
                  <p className="text-[12px] text-ink-600 mt-0.5">Automatically queue AI analysis when new images are imported.</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.autoGenerateOnImport}
                  onClick={() => update('autoGenerateOnImport', !draft.autoGenerateOnImport)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                    draft.autoGenerateOnImport ? 'bg-brand-600' : 'bg-paper-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition mt-0.5 ${
                      draft.autoGenerateOnImport ? 'translate-x-[22px]' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </label>

              <div className="grid grid-cols-2 gap-5 pt-1">
                <div>
                  <label className="label" htmlFor="title-max">Title max length</label>
                  <input
                    id="title-max"
                    type="number"
                    min={50}
                    max={200}
                    value={draft.titleMaxLength}
                    onChange={(e) => update('titleMaxLength', Number(e.target.value))}
                    className="input"
                  />
                  <p className="text-[11px] text-ink-600 mt-1.5">Adobe Stock allows up to 200 characters.</p>
                </div>
                <div>
                  <label className="label" htmlFor="keyword-count">Target keyword count</label>
                  <input
                    id="keyword-count"
                    type="number"
                    min={MIN_KEYWORDS}
                    max={MAX_KEYWORDS}
                    value={draft.keywordCount}
                    onChange={(e) => update('keywordCount', Number(e.target.value))}
                    className="input"
                  />
                  <p className="text-[11px] text-ink-600 mt-1.5">
                    AI targets this many keywords per run. Adobe Stock accepts 26–49 keywords per image.
                  </p>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-paper-200 flex items-center justify-between bg-paper-50/50 rounded-b-2xl">
              <p className="text-[12px] text-ink-600">
                {saved ? <span className="text-emerald-700 font-medium">Settings saved.</span> : 'Changes apply to new metadata generation runs.'}
              </p>
              <button onClick={handleSave} className="btn-primary">
                <Save size={16} />
                Save settings
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="panel p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Shield size={18} className="text-emerald-700" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-ink-900">Local-only processing</h3>
                <p className="text-[12px] text-ink-600 mt-0.5">Privacy by default</p>
              </div>
            </div>
            <ul className="space-y-3 text-[13px] text-ink-700">
              <li className="flex gap-2"><span className="text-emerald-600 mt-0.5">•</span><span>Images are analyzed on your machine through Ollama.</span></li>
              <li className="flex gap-2"><span className="text-emerald-600 mt-0.5">•</span><span>No paid AI APIs or external uploads.</span></li>
              <li className="flex gap-2"><span className="text-emerald-600 mt-0.5">•</span><span>Metadata and CSV files stay local.</span></li>
            </ul>
          </div>

          <div className="panel p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info size={16} className="text-ink-600" />
              <h3 className="text-sm font-semibold text-ink-900">Application info</h3>
            </div>
            <dl className="space-y-3 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Version</dt>
                <dd className="font-medium text-ink-900">0.1.0 (Frontend preview)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Platform</dt>
                <dd className="font-medium text-ink-900">Electron + React</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">AI runtime</dt>
                <dd className="font-medium text-ink-900">Ollama (local)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Default model</dt>
                <dd className="font-medium text-ink-900">qwen2.5vl:7b</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">CSV format</dt>
                <dd className="font-medium text-ink-900">Adobe Stock (4 columns)</dd>
              </div>
            </dl>
          </div>

          <div className="panel p-5 border-emerald-200 bg-emerald-50/50">
            <p className="text-[12px] font-semibold text-emerald-900 mb-1">Desktop mode</p>
            <p className="text-[12px] text-emerald-800 leading-relaxed">
              When running in Electron, imports, Ollama analysis, settings persistence, and CSV export use local backend services. In browser preview, mock data is shown.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
