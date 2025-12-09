'use client'

import { useState, useEffect, useCallback } from 'react'
import Editor from '@monaco-editor/react'
import { Save, FileText, Loader2, Command } from 'lucide-react'

interface FileEditorProps {
  sandboxId: string
  filePath: string | null
  onSave?: () => void
}

export default function FileEditor({ sandboxId, filePath, onSave }: FileEditorProps) {
  const [content, setContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDirty, setIsDirty] = useState(false)

  useEffect(() => {
    if (filePath) {
      loadFile(filePath)
    } else {
      setContent('')
      setOriginalContent('')
      setIsDirty(false)
    }
  }, [filePath, sandboxId])

  const loadFile = async (path: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(
        `/api/files?sandboxId=${sandboxId}&path=${encodeURIComponent(path)}&action=read`
      )
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to read file')
      }
      const data = await response.json()
      const fileContent = typeof data.content === 'string' ? data.content : ''
      setContent(fileContent)
      setOriginalContent(fileContent)
      setIsDirty(false)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      setContent('')
      setOriginalContent('')
    } finally {
      setLoading(false)
    }
  }

  const saveFile = useCallback(async () => {
    if (!filePath) return

    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandboxId,
          path: filePath,
          content,
        }),
      })
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to save file')
      }
      setOriginalContent(content)
      setIsDirty(false)
      onSave?.()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
    } finally {
      setSaving(false)
    }
  }, [filePath, sandboxId, content, onSave])

  const handleEditorChange = (value: string | undefined) => {
    const newContent = value || ''
    setContent(newContent)
    setIsDirty(newContent !== originalContent)
  }

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        if (isDirty && filePath) {
          saveFile()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDirty, filePath, saveFile])

  const getLanguage = (path: string | null) => {
    if (!path) return 'plaintext'
    const ext = path.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'js':
        return 'javascript'
      case 'jsx':
        return 'javascript'
      case 'ts':
        return 'typescript'
      case 'tsx':
        return 'typescript'
      case 'json':
        return 'json'
      case 'md':
        return 'markdown'
      case 'css':
        return 'css'
      case 'scss':
        return 'scss'
      case 'html':
        return 'html'
      case 'py':
        return 'python'
      case 'sh':
      case 'bash':
        return 'shell'
      case 'yml':
      case 'yaml':
        return 'yaml'
      case 'xml':
        return 'xml'
      case 'sql':
        return 'sql'
      case 'graphql':
      case 'gql':
        return 'graphql'
      default:
        return 'plaintext'
    }
  }

  if (!filePath) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950 text-gray-500">
        <div className="text-center">
          <FileText size={48} className="mx-auto mb-3 opacity-30" />
          <div>Select a file to edit</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono text-gray-300 truncate" title={filePath}>
            {filePath}
          </span>
          {isDirty && (
            <span className="text-xs text-yellow-400">● Modified</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {error && (
            <span className="text-xs text-red-400">{error}</span>
          )}
          <button
            onClick={saveFile}
            disabled={!isDirty || saving}
            className="flex items-center gap-1.5 px-3 py-1 text-sm bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors"
          >
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            {saving ? 'Saving...' : 'Save'}
          </button>
          <span className="flex items-center gap-0.5 text-xs text-gray-500">
            <Command size={10} />S
          </span>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-400 gap-2">
            <Loader2 size={16} className="animate-spin" />
            Loading file...
          </div>
        ) : (
          <Editor
            height="100%"
            language={getLanguage(filePath)}
            value={content}
            onChange={handleEditorChange}
            theme="vs-dark"
            options={{
              minimap: { enabled: true },
              fontSize: 14,
              lineNumbers: 'on',
              wordWrap: 'on',
              tabSize: 2,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 8, bottom: 8 },
            }}
          />
        )}
      </div>
    </div>
  )
}
