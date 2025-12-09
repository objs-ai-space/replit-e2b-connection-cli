'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Globe, FolderOpen, Play, Power, X, ExternalLink, Eye, EyeOff, Trash2 } from 'lucide-react'

export default function Terminal() {
  const searchParams = useSearchParams()
  const [output, setOutput] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [sandboxId, setSandboxId] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [sandboxUrl, setSandboxUrl] = useState<string | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [output])

  useEffect(() => {
    // Check if sandboxId is in URL params
    const urlSandboxId = searchParams?.get('sandboxId')
    if (urlSandboxId && !isConnected) {
      connectToSandbox(urlSandboxId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const connectToSandbox = async (targetSandboxId: string) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'connect',
          sandboxId: targetSandboxId 
        }),
      })
      const data = await response.json()
      if (response.ok) {
        setSandboxId(data.sandboxId)
        setIsConnected(true)
        addOutput(`✓ Connected to sandbox: ${data.sandboxId}`)
        addOutput('Type commands below to interact with the sandbox.')
        fetchSandboxUrl(data.sandboxId)
      } else {
        addOutput(`✗ Error: ${data.error}`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      addOutput(`✗ Failed to connect to sandbox: ${errorMessage}`)
    } finally {
      setIsLoading(false)
    }
  }

  const createSandbox = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create' }),
      })
      const data = await response.json()
      if (response.ok) {
        setSandboxId(data.sandboxId)
        setIsConnected(true)
        addOutput(`✓ Sandbox created: ${data.sandboxId}`)
        addOutput('Type commands below to interact with the sandbox.')
        fetchSandboxUrl(data.sandboxId)
      } else {
        addOutput(`✗ Error: ${data.error}`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      addOutput(`✗ Failed to create sandbox: ${errorMessage}`)
    } finally {
      setIsLoading(false)
    }
  }

  const closeSandbox = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close' }),
      })
      const data = await response.json()
      if (response.ok) {
        setIsConnected(false)
        setSandboxId(null)
        setSandboxUrl(null)
        setShowPreview(false)
        addOutput('✓ Sandbox closed')
      } else {
        addOutput(`✗ Error: ${data.error}`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      addOutput(`✗ Failed to close sandbox: ${errorMessage}`)
    } finally {
      setIsLoading(false)
    }
  }

  const killSandbox = async () => {
    if (!sandboxId) return
    
    setIsLoading(true)
    try {
      const response = await fetch('/api/sandbox/kill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sandboxId }),
      })
      const data = await response.json()
      if (response.ok) {
        setIsConnected(false)
        setSandboxId(null)
        setSandboxUrl(null)
        setShowPreview(false)
        addOutput('✓ Sandbox killed')
      } else {
        addOutput(`✗ Error: ${data.error}`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      addOutput(`✗ Failed to kill sandbox: ${errorMessage}`)
    } finally {
      setIsLoading(false)
    }
  }

  const addOutput = (text: string) => {
    setOutput((prev) => [...prev, text])
  }

  const fetchSandboxUrl = async (targetSandboxId: string, port: number = 3000) => {
    try {
      const response = await fetch(`/api/sandbox/url?sandboxId=${targetSandboxId}&port=${port}`)
      if (response.ok) {
        const data = await response.json()
        setSandboxUrl(data.url)
        addOutput(`🌐 Public URL: ${data.url}`)
      }
    } catch (error) {
      console.error('Failed to fetch sandbox URL:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return

    const command = input.trim()
    setInput('')
    addOutput(`$ ${command}`)

    if (!isConnected) {
      addOutput('✗ No sandbox connected. Click "Connect Sandbox" first.')
      return
    }

    try {
      const response = await fetch('/api/terminal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, sandboxId }),
      })
      const data = await response.json()
      if (response.ok) {
        if (data.output) {
          addOutput(data.output)
        }
        if (data.exitCode !== undefined && data.exitCode !== 0) {
          addOutput(`[Exit code: ${data.exitCode}]`)
        }
      } else {
        addOutput(`✗ Error: ${data.error}`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      addOutput(`✗ Failed to execute command: ${errorMessage}`)
    }
  }

  return (
    <div className="flex flex-col h-full w-full max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">E2B Terminal</h1>
        <div className="flex items-center gap-2">
          {isConnected && sandboxUrl && (
            <>
              <button
                onClick={() => setShowPreview(!showPreview)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-emerald-600 hover:bg-emerald-700 rounded transition-colors text-white"
                title={showPreview ? 'Hide preview' : 'Show preview'}
              >
                {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                Preview
              </button>
              <a
                href={sandboxUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 hover:bg-green-700 rounded transition-colors text-white font-mono"
                title="Open in new tab"
              >
                <Globe size={14} />
                <span className="max-w-[200px] truncate">{sandboxUrl.replace('https://', '')}</span>
                <ExternalLink size={12} />
              </a>
            </>
          )}
          {isConnected && sandboxId && (
            <Link
              href={`/files?sandboxId=${sandboxId}`}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-700 rounded transition-colors text-white"
            >
              <FolderOpen size={14} />
              Files
            </Link>
          )}
          {!isConnected ? (
            <button
              onClick={createSandbox}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Power size={16} />
              {isLoading ? 'Connecting...' : 'Connect Sandbox'}
            </button>
          ) : (
            <>
              <button
                onClick={closeSandbox}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Disconnect (sandbox keeps running)"
              >
                <X size={16} />
                Disconnect
              </button>
              <button
                onClick={killSandbox}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Kill sandbox (stops it completely)"
              >
                <Trash2 size={16} />
                Kill
              </button>
            </>
          )}
        </div>
      </div>

      {/* Preview iframe */}
      {showPreview && sandboxUrl && (
        <div className="mb-4 border border-gray-700 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
            <div className="flex items-center gap-2 text-sm">
              <Globe size={14} className="text-green-400" />
              <span className="font-mono text-gray-300">{sandboxUrl.replace('https://', '')}</span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={sandboxUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 hover:bg-gray-700 rounded transition-colors"
                title="Open in new tab"
              >
                <ExternalLink size={14} />
              </a>
              <button
                onClick={() => setShowPreview(false)}
                className="p-1.5 hover:bg-gray-700 rounded transition-colors"
                title="Close preview"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <iframe
            src={sandboxUrl}
            className="w-full h-80 bg-white"
            title="Sandbox Preview"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </div>
      )}

      <div className="flex-1 bg-black text-green-400 font-mono text-sm rounded-lg p-4 overflow-y-auto mb-4" ref={outputRef}>
        {output.length === 0 ? (
          <div className="text-gray-500">No output yet. Connect a sandbox to get started.</div>
        ) : (
          output.map((line, index) => (
            <div key={index} className="mb-1">
              {line}
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <span className="text-green-400 font-mono">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-gray-900 text-green-400 font-mono px-2 py-1 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder={isConnected ? 'Enter command...' : 'Connect sandbox first...'}
          disabled={!isConnected}
        />
        <button
          type="submit"
          disabled={!isConnected || !input.trim()}
          className="flex items-center gap-1.5 px-4 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play size={14} />
          Run
        </button>
      </form>
    </div>
  )
}
