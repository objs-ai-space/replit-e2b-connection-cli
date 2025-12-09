'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, Plus, Loader2, Cpu, HardDrive, Calendar, User, Globe, Lock, CheckCircle2, XCircle, Clock, Trash2 } from 'lucide-react'

interface Template {
  templateID: string
  aliases?: string[]
  name?: string
  public: boolean
  cpuCount: number
  memoryMB: number
  createdBy?: {
    email?: string
    id?: string
  }
  createdAt: string
  diskSizeMB: number
  envdVersion?: string
  buildStatus: string
  buildCount?: number
  spawnCount?: number
}

export default function TemplatesList() {
  const router = useRouter()
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creatingSandbox, setCreatingSandbox] = useState<string | null>(null)
  const [deletingTemplate, setDeletingTemplate] = useState<string | null>(null)

  useEffect(() => {
    fetchTemplates()
  }, [])

  const fetchTemplates = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/templates')
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to fetch templates')
      }
      const data = await response.json()
      setTemplates(data.templates || data || [])
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return dateString
    }
  }

  const createSandbox = async (templateId: string) => {
    try {
      setCreatingSandbox(templateId)
      const response = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-from-template',
          templateId,
        }),
      })

      const data = await response.json()
      if (response.ok) {
        router.push(`/terminal?sandboxId=${data.sandboxId}`)
      } else {
        setError(`Failed to create sandbox: ${data.error}`)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(`Failed to create sandbox: ${errorMessage}`)
    } finally {
      setCreatingSandbox(null)
    }
  }

  const deleteTemplate = async (templateId: string, templateName: string) => {
    if (!confirm(`Are you sure you want to delete template "${templateName || templateId}"? This action cannot be undone.`)) {
      return
    }

    try {
      setDeletingTemplate(templateId)
      const response = await fetch('/api/templates/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId }),
      })

      const data = await response.json()
      if (response.ok) {
        // Remove from local state
        setTemplates(prev => prev.filter(t => t.templateID !== templateId))
      } else {
        setError(`Failed to delete template: ${data.error}`)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(`Failed to delete template: ${errorMessage}`)
    } finally {
      setDeletingTemplate(null)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'uploaded':
        return <CheckCircle2 size={14} className="text-emerald-400" />
      case 'failed':
        return <XCircle size={14} className="text-red-400" />
      default:
        return <Clock size={14} className="text-amber-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'uploaded':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      case 'failed':
        return 'bg-red-500/10 text-red-400 border-red-500/20'
      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            Templates
          </h1>
          <p className="text-xs text-gray-500">
            {templates.length} template{templates.length !== 1 ? 's' : ''} available
          </p>
        </div>
        <button
          onClick={fetchTemplates}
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
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-gray-500" />
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <HardDrive size={48} className="mb-4 opacity-30" />
            <p>No templates found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pb-4">
            {templates.map((template) => (
              <div
                key={template.templateID}
                className="group relative bg-gradient-to-br from-gray-800/80 to-gray-900/80 border border-gray-700/50 rounded-lg p-3 hover:border-gray-600/50 transition-all hover:shadow-lg hover:shadow-black/20"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {template.public ? (
                        <Globe size={12} className="text-emerald-400 flex-shrink-0" />
                      ) : (
                        <Lock size={12} className="text-gray-500 flex-shrink-0" />
                      )}
                      <h3 className="text-sm font-semibold text-white truncate">
                        {template.aliases?.[0] || template.name || 'Unnamed'}
                      </h3>
                    </div>
                    <p className="text-[10px] font-mono text-gray-500 truncate" title={template.templateID}>
                      {template.templateID.slice(0, 12)}...
                    </p>
                  </div>
                  <span className={`flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] rounded border ${getStatusColor(template.buildStatus)}`}>
                    {getStatusIcon(template.buildStatus)}
                    <span className="hidden sm:inline">{template.buildStatus}</span>
                  </span>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="bg-gray-900/50 rounded p-1.5">
                    <div className="flex items-center gap-1 text-gray-500 text-[10px] mb-0.5">
                      <Cpu size={10} />
                      <span className="hidden sm:inline">vCPU</span>
                    </div>
                    <p className="text-sm font-semibold text-white">{template.cpuCount || 0}</p>
                  </div>
                  <div className="bg-gray-900/50 rounded p-1.5">
                    <div className="flex items-center gap-1 text-gray-500 text-[10px] mb-0.5">
                      <HardDrive size={10} />
                      <span className="hidden sm:inline">RAM</span>
                    </div>
                    <p className="text-sm font-semibold text-white">{template.memoryMB || 0}<span className="text-[10px] text-gray-500 ml-0.5">MB</span></p>
                  </div>
                  <div className="bg-gray-900/50 rounded p-1.5">
                    <div className="flex items-center gap-1 text-gray-500 text-[10px] mb-0.5">
                      <HardDrive size={10} />
                      <span className="hidden sm:inline">Disk</span>
                    </div>
                    <p className="text-sm font-semibold text-white">{template.diskSizeMB || 0}<span className="text-[10px] text-gray-500 ml-0.5">MB</span></p>
                  </div>
                </div>

                {/* Meta info */}
                <div className="flex items-center gap-2 text-[10px] text-gray-500 mb-2">
                  {template.createdBy?.email && (
                    <div className="flex items-center gap-0.5 truncate">
                      <User size={10} />
                      <span className="truncate max-w-[80px]">{template.createdBy.email.split('@')[0]}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-0.5">
                    <Calendar size={10} />
                    {formatDate(template.createdAt)}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-1.5">
                  <button
                    onClick={() => createSandbox(template.templateID)}
                    disabled={creatingSandbox === template.templateID || template.buildStatus !== 'uploaded'}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed rounded transition-colors"
                  >
                    {creatingSandbox === template.templateID ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Plus size={12} />
                    )}
                    <span className="hidden sm:inline">{creatingSandbox === template.templateID ? 'Creating...' : 'Create'}</span>
                  </button>
                  <button
                    onClick={() => deleteTemplate(template.templateID, template.aliases?.[0] || template.name || '')}
                    disabled={deletingTemplate === template.templateID}
                    className="flex items-center justify-center px-2 py-1.5 text-xs font-medium bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors border border-red-600/30"
                    title="Delete template"
                  >
                    {deletingTemplate === template.templateID ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Trash2 size={12} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
