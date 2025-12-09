'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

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

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('en-US', {
        month: 'numeric',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return dateString
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">E2B Templates</h1>
          <Link
            href="/"
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Back to Terminal
          </Link>
        </div>

        {loading && (
          <div className="text-center py-8 text-gray-400">Loading templates...</div>
        )}

        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded p-4 mb-4">
            <p className="text-red-200">Error: {error}</p>
            <button
              onClick={fetchTemplates}
              className="mt-2 px-4 py-2 bg-red-700 hover:bg-red-600 rounded"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left p-3">Access</th>
                  <th className="text-left p-3">Template ID</th>
                  <th className="text-left p-3">Name</th>
                  <th className="text-left p-3">vCPUs</th>
                  <th className="text-left p-3">RAM (MiB)</th>
                  <th className="text-left p-3">Created By</th>
                  <th className="text-left p-3">Created At</th>
                  <th className="text-left p-3">Disk Size (MiB)</th>
                  <th className="text-left p-3">Envd Version</th>
                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {templates.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center p-8 text-gray-400">
                      No templates found
                    </td>
                  </tr>
                ) : (
                  templates.map((template) => (
                    <tr
                      key={template.templateID}
                      className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="p-3">
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            template.public
                              ? 'bg-green-900/50 text-green-300'
                              : 'bg-gray-700 text-gray-300'
                          }`}
                        >
                          {template.public ? 'Public' : 'Private'}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-sm text-gray-300">
                        {template.templateID}
                      </td>
                      <td className="p-3 font-medium">
                        {template.aliases?.[0] || template.name || '-'}
                      </td>
                      <td className="p-3">{template.cpuCount || 0}</td>
                      <td className="p-3">{template.memoryMB || 0}</td>
                      <td className="p-3 text-sm text-gray-400">
                        {template.createdBy?.email || '-'}
                      </td>
                      <td className="p-3 text-sm text-gray-400">
                        {formatDate(template.createdAt)}
                      </td>
                      <td className="p-3">{template.diskSizeMB || 0}</td>
                      <td className="p-3 text-sm text-gray-400">
                        {template.envdVersion || '-'}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            template.buildStatus === 'uploaded'
                              ? 'bg-green-900/50 text-green-300'
                              : template.buildStatus === 'failed'
                              ? 'bg-red-900/50 text-red-300'
                              : 'bg-yellow-900/50 text-yellow-300'
                          }`}
                        >
                          {template.buildStatus || 'unknown'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

