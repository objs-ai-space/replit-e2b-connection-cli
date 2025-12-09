'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Trash2, RefreshCw, Globe, 
  Cpu, HardDrive, Clock, Box, Loader2, Download 
} from 'lucide-react'

interface Sandbox {
  sandboxId: string
  templateId: string
  name?: string
  alias?: string
  state: string
  cpuCount: number
  memoryMB: number
  startedAt: string
  endAt?: string
  envdVersion?: string
  metadata?: Record<string, string>
}

export default function SandboxesList() {
  const router = useRouter()
  const [sandboxes, setSandboxes] = useState<Sandbox[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [loadingUrls, setLoadingUrls] = useState<Record<string, boolean>>({})
  const [killingIds, setKillingIds] = useState<Set<string>>(new Set())
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchSandboxes()
    const interval = setInterval(fetchSandboxes, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchSandboxes = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/sandboxes')
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to fetch sandboxes')
      }
      const data = await response.json()
      setSandboxes(data.sandboxes || data || [])
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    } catch {
      return dateString
    }
  }

  const getTimeAgo = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      
      if (diffMins < 1) return 'just now'
      if (diffMins < 60) return `${diffMins}m ago`
      const diffHours = Math.floor(diffMins / 60)
      if (diffHours < 24) return `${diffHours}h ago`
      return `${Math.floor(diffHours / 24)}d ago`
    } catch {
      return ''
    }
  }

  const killSandbox = async (sandboxId: string) => {
    if (killingIds.has(sandboxId)) return
    
    setKillingIds(prev => new Set(prev).add(sandboxId))
    try {
      const response = await fetch('/api/sandbox/kill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sandboxId }),
      })
      
      if (response.ok) {
        setSandboxes(prev => prev.filter(s => s.sandboxId !== sandboxId))
      } else {
        const data = await response.json()
        console.error('Failed to kill sandbox:', data.error)
      }
    } catch (err) {
      console.error('Failed to kill sandbox:', err)
    } finally {
      setKillingIds(prev => {
        const next = new Set(prev)
        next.delete(sandboxId)
        return next
      })
    }
  }

  const downloadCodebase = async (sandboxId: string) => {
    if (downloadingIds.has(sandboxId)) return
    
    setDownloadingIds(prev => new Set(prev).add(sandboxId))
    try {
      const response = await fetch('/api/sandbox/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sandboxId }),
      })
      
      const data = await response.json()
      if (response.ok && data.downloadUrl) {
        // Open download URL in new tab
        window.open(data.downloadUrl, '_blank')
      } else {
        console.error('Failed to download codebase:', data.error)
        setError(`Download failed: ${data.error}`)
      }
    } catch (err) {
      console.error('Failed to download codebase:', err)
      setError('Failed to download codebase')
    } finally {
      setDownloadingIds(prev => {
        const next = new Set(prev)
        next.delete(sandboxId)
        return next
      })
    }
  }

  const fetchSandboxUrl = async (sandboxId: string, port: number = 3000) => {
    if (loadingUrls[sandboxId] || urls[sandboxId]) return urls[sandboxId]
    
    setLoadingUrls(prev => ({ ...prev, [sandboxId]: true }))
    try {
      const response = await fetch(`/api/sandbox/url?sandboxId=${sandboxId}&port=${port}`)
      if (response.ok) {
        const data = await response.json()
        setUrls(prev => ({ ...prev, [sandboxId]: data.url }))
        return data.url
      }
    } catch (err) {
      console.error('Failed to fetch sandbox URL:', err)
    } finally {
      setLoadingUrls(prev => ({ ...prev, [sandboxId]: false }))
    }
    return null
  }

  useEffect(() => {
    sandboxes.forEach(sandbox => {
      if (sandbox.state === 'running' && !urls[sandbox.sandboxId] && !loadingUrls[sandbox.sandboxId]) {
        fetchSandboxUrl(sandbox.sandboxId)
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sandboxes])

  const getStateColor = (state: string) => {
    switch (state) {
      case 'running':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      case 'paused':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Sandboxes
          </h1>
          <p className="text-xs text-gray-500">
            {sandboxes.filter(s => s.state === 'running').length} running · {sandboxes.length} total
          </p>
        </div>
        <button
          onClick={fetchSandboxes}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded transition-all hover:border-gray-600"
          disabled={loading}
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded p-2 mb-4">
          <p className="text-red-400 text-xs">{error}</p>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {loading && sandboxes.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-gray-500" />
          </div>
        ) : sandboxes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Box size={48} className="mb-4 opacity-30" />
            <p className="mb-2">No running sandboxes</p>
            <p className="text-sm text-gray-600">Create one from a template to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 pb-4">
            {sandboxes.map((sandbox) => (
              <div
                key={sandbox.sandboxId}
                onClick={() => sandbox.state === 'running' && router.push(`/workspace?sandboxId=${sandbox.sandboxId}`)}
                className={`group relative bg-gray-800/60 border rounded-lg p-2.5 transition-all hover:bg-gray-800/80 ${
                  sandbox.state === 'running' 
                    ? 'border-emerald-500/30 hover:border-emerald-500/50 cursor-pointer' 
                    : 'border-gray-700/50 hover:border-gray-600/50'
                }`}
              >
                {/* Row 1: State + ID + Delete */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className={`flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded ${getStateColor(sandbox.state)}`}>
                      {sandbox.state === 'running' && (
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
                        </span>
                      )}
                      {sandbox.state}
                    </span>
                    <span className="font-mono text-[11px] text-white truncate" title={sandbox.sandboxId}>
                      {sandbox.sandboxId}
                    </span>
                  </div>
                  <div className="relative z-10 flex items-center gap-1 flex-shrink-0">
                    {sandbox.state === 'running' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); downloadCodebase(sandbox.sandboxId); }}
                        disabled={downloadingIds.has(sandbox.sandboxId)}
                        className="p-1 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 disabled:opacity-50 rounded transition-colors"
                        title="Download codebase"
                      >
                        {downloadingIds.has(sandbox.sandboxId) ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Download size={12} />
                        )}
                      </button>
                    )}
                  <button
                    onClick={(e) => { e.stopPropagation(); killSandbox(sandbox.sandboxId); }}
                    disabled={killingIds.has(sandbox.sandboxId)}
                      className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50 rounded transition-colors"
                    title="Delete sandbox"
                  >
                    {killingIds.has(sandbox.sandboxId) ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Trash2 size={12} />
                    )}
                  </button>
                  </div>
                </div>

                {/* Row 2: Template + Stats */}
                <div className="flex items-center justify-between text-[10px] text-gray-400 mb-2">
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <span className="text-gray-500">tpl:</span>
                    <span className="font-mono truncate" title={sandbox.templateId}>{sandbox.templateId}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <span className="flex items-center gap-0.5"><Cpu size={9} />{sandbox.cpuCount || 0}</span>
                    <span className="flex items-center gap-0.5"><HardDrive size={9} />{sandbox.memoryMB || 0}</span>
                    <span className="flex items-center gap-0.5"><Clock size={9} />{getTimeAgo(sandbox.startedAt)}</span>
                  </div>
                </div>

                {/* Row 3: URL (if available) */}
                {urls[sandbox.sandboxId] && (
                  <div className="flex items-center gap-1 text-[10px]" onClick={(e) => e.stopPropagation()}>
                    <Globe size={10} className="text-emerald-400 flex-shrink-0" />
                    <a 
                      href={urls[sandbox.sandboxId]} 
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:text-emerald-300 truncate font-mono"
                    >
                      {urls[sandbox.sandboxId].replace('https://', '')}
                    </a>
                  </div>
                )}

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
