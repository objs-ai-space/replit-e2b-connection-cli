'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import FileBrowser from '../components/FileBrowser'
import FileEditor from '../components/FileEditor'
import { Terminal, Home, Loader2, FolderOpen, ArrowLeft } from 'lucide-react'

function FilesContent() {
  const searchParams = useSearchParams()
  const [sandboxId, setSandboxId] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const urlSandboxId = searchParams?.get('sandboxId')
    if (urlSandboxId) {
      connectToSandbox(urlSandboxId)
    }
  }, [searchParams])

  const connectToSandbox = async (targetSandboxId: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'connect',
          sandboxId: targetSandboxId,
        }),
      })
      const data = await response.json()
      if (response.ok) {
        setSandboxId(data.sandboxId)
        setIsConnected(true)
      } else {
        setError(data.error || 'Failed to connect')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileSelect = (path: string) => {
    setSelectedFile(path)
  }

  const handleFileSave = () => {
    // Optionally refresh the file browser or show a notification
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 text-white">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto mb-3 animate-spin text-blue-400" />
          <div>Connecting to sandbox...</div>
        </div>
      </div>
    )
  }

  if (!isConnected || !sandboxId) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 text-white">
        <div className="text-center max-w-md">
          <FolderOpen size={48} className="mx-auto mb-4 text-gray-500" />
          <h1 className="text-2xl font-bold mb-4">File Editor</h1>
          {error ? (
            <div className="text-red-400 mb-4">{error}</div>
          ) : (
            <p className="text-gray-400 mb-4">
              Connect to a sandbox to browse and edit files.
            </p>
          )}
          <div className="flex gap-2 justify-center">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
            >
              <ArrowLeft size={16} />
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Sidebar */}
      <div className="w-64 flex flex-col border-r border-gray-700">
        <div className="p-3 border-b border-gray-700 flex items-center justify-between">
          <h1 className="font-bold">Files</h1>
          <div className="flex gap-1">
            <Link
              href={`/workspace?sandboxId=${sandboxId}`}
              className="p-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
              title="Workspace"
            >
              <Terminal size={14} />
            </Link>
            <Link
              href="/"
              className="p-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors"
              title="Dashboard"
            >
              <Home size={14} />
            </Link>
          </div>
        </div>
        <div className="text-xs text-gray-500 px-3 py-1 border-b border-gray-800">
          Sandbox: <span className="font-mono">{sandboxId.slice(0, 12)}...</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <FileBrowser
            sandboxId={sandboxId}
            onFileSelect={handleFileSelect}
            selectedFile={selectedFile}
          />
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <FileEditor
          sandboxId={sandboxId}
          filePath={selectedFile}
          onSave={handleFileSave}
        />
      </div>
    </div>
  )
}

export default function FilesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-gray-900 text-white">
          <Loader2 size={24} className="animate-spin" />
        </div>
      }
    >
      <FilesContent />
    </Suspense>
  )
}
