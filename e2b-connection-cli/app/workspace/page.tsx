'use client'

import { useState, useEffect, Suspense, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Editor from '@monaco-editor/react'
import { 
  Terminal, Home, Loader2, FolderOpen, ArrowLeft, Globe, ExternalLink, 
  ChevronUp, RefreshCw, Folder, File, FileJson, FileCode, FileText, 
  Code2, Palette, Hash, Settings, Save, Command, X, PanelLeftClose, 
  PanelLeft, Maximize2, Minimize2, Play, Trash2
} from 'lucide-react'

interface FileEntry {
  name: string
  type: 'file' | 'dir'
  path: string
}

function WorkspaceContent() {
  const searchParams = useSearchParams()
  const [sandboxId, setSandboxId] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // File browser state
  const [currentPath, setCurrentPath] = useState('/home/user')
  const [files, setFiles] = useState<FileEntry[]>([])
  const [filesLoading, setFilesLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  
  // Editor state
  const [content, setContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [editorLoading, setEditorLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  
  // Preview state
  const [sandboxUrl, setSandboxUrl] = useState<string | null>(null)
  const [showPreview, setShowPreview] = useState(true)
  const [previewExpanded, setPreviewExpanded] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)
  
  // Layout state
  const [showSidebar, setShowSidebar] = useState(true)
  
  // Terminal state
  const [terminalOutput, setTerminalOutput] = useState<string[]>([])
  const [terminalInput, setTerminalInput] = useState('')
  const [showTerminal, setShowTerminal] = useState(false)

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
        fetchSandboxUrl(data.sandboxId)
        fetchFiles('/home/user')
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

  const fetchSandboxUrl = async (targetSandboxId: string, port: number = 3000) => {
    try {
      const response = await fetch(`/api/sandbox/url?sandboxId=${targetSandboxId}&port=${port}`)
      if (response.ok) {
        const data = await response.json()
        setSandboxUrl(data.url)
      }
    } catch (err) {
      console.error('Failed to fetch sandbox URL:', err)
    }
  }

  const fetchFiles = async (path: string) => {
    if (!sandboxId && !searchParams?.get('sandboxId')) return
    const id = sandboxId || searchParams?.get('sandboxId')
    
    setFilesLoading(true)
    try {
      const response = await fetch(`/api/files?sandboxId=${id}&path=${encodeURIComponent(path)}&action=list`)
      if (response.ok) {
        const data = await response.json()
        const fileList: FileEntry[] = (data.files || []).map((file: { name: string; type: string }) => ({
          name: file.name,
          type: file.type === 'dir' ? 'dir' : 'file',
          path: path === '/' ? `/${file.name}` : `${path}/${file.name}`,
        }))
        fileList.sort((a, b) => {
          if (a.type === 'dir' && b.type !== 'dir') return -1
          if (a.type !== 'dir' && b.type === 'dir') return 1
          return a.name.localeCompare(b.name)
        })
        setFiles(fileList)
        setCurrentPath(path)
      }
    } catch (err) {
      console.error('Failed to fetch files:', err)
    } finally {
      setFilesLoading(false)
    }
  }

  const loadFile = async (path: string) => {
    if (!sandboxId) return
    
    setEditorLoading(true)
    setSelectedFile(path)
    try {
      const response = await fetch(`/api/files?sandboxId=${sandboxId}&path=${encodeURIComponent(path)}&action=read`)
      if (response.ok) {
        const data = await response.json()
        const fileContent = typeof data.content === 'string' ? data.content : ''
        setContent(fileContent)
        setOriginalContent(fileContent)
        setIsDirty(false)
      }
    } catch (err) {
      console.error('Failed to load file:', err)
    } finally {
      setEditorLoading(false)
    }
  }

  const saveFile = useCallback(async () => {
    if (!selectedFile || !sandboxId) return

    setSaving(true)
    try {
      const response = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandboxId,
          path: selectedFile,
          content,
        }),
      })
      if (response.ok) {
        setOriginalContent(content)
        setIsDirty(false)
      }
    } catch (err) {
      console.error('Failed to save file:', err)
    } finally {
      setSaving(false)
    }
  }, [selectedFile, sandboxId, content])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        if (isDirty && selectedFile) {
          saveFile()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDirty, selectedFile, saveFile])

  const handleEditorChange = (value: string | undefined) => {
    const newContent = value || ''
    setContent(newContent)
    setIsDirty(newContent !== originalContent)
  }

  const handleFileClick = (file: FileEntry) => {
    if (file.type === 'dir') {
      fetchFiles(file.path)
    } else {
      loadFile(file.path)
    }
  }

  const navigateUp = () => {
    const parentPath = currentPath.split('/').slice(0, -1).join('/') || '/'
    fetchFiles(parentPath)
  }

  const runCommand = async () => {
    if (!terminalInput.trim() || !sandboxId) return

    const command = terminalInput.trim()
    setTerminalInput('')
    setTerminalOutput(prev => [...prev, `$ ${command}`])

    try {
      const response = await fetch('/api/terminal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, sandboxId }),
      })
      const data = await response.json()
      if (response.ok && data.output) {
        setTerminalOutput(prev => [...prev, data.output])
      } else if (data.error) {
        setTerminalOutput(prev => [...prev, `Error: ${data.error}`])
      }
    } catch (err) {
      setTerminalOutput(prev => [...prev, 'Failed to execute command'])
    }
  }

  const getFileIcon = (file: FileEntry) => {
    if (file.type === 'dir') return <Folder size={14} className="text-yellow-400" />
    const ext = file.name.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'js': case 'jsx': return <FileCode size={14} className="text-yellow-300" />
      case 'ts': case 'tsx': return <Code2 size={14} className="text-blue-400" />
      case 'json': return <FileJson size={14} className="text-amber-400" />
      case 'md': return <FileText size={14} className="text-gray-400" />
      case 'css': case 'scss': return <Palette size={14} className="text-pink-400" />
      case 'html': return <Globe size={14} className="text-orange-400" />
      case 'py': return <Hash size={14} className="text-green-400" />
      default: return <File size={14} className="text-gray-400" />
    }
  }

  const getLanguage = (path: string | null) => {
    if (!path) return 'plaintext'
    const ext = path.split('.').pop()?.toLowerCase()
    const langMap: Record<string, string> = {
      js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
      json: 'json', md: 'markdown', css: 'css', scss: 'scss', html: 'html',
      py: 'python', sh: 'shell', yml: 'yaml', yaml: 'yaml'
    }
    return langMap[ext || ''] || 'plaintext'
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-950 text-white">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto mb-3 animate-spin text-blue-400" />
          <div>Connecting to sandbox...</div>
        </div>
      </div>
    )
  }

  if (!isConnected || !sandboxId) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-950 text-white">
        <div className="text-center max-w-md">
          <FolderOpen size={48} className="mx-auto mb-4 text-gray-500" />
          <h1 className="text-2xl font-bold mb-4">Workspace</h1>
          {error ? (
            <div className="text-red-400 mb-4">{error}</div>
          ) : (
            <p className="text-gray-400 mb-4">Connect to a sandbox to open the workspace.</p>
          )}
          <Link
            href="/"
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors mx-auto w-fit"
          >
            <ArrowLeft size={16} />
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white overflow-hidden">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors" title="Dashboard">
            <Home size={18} />
          </Link>
          <div className="w-px h-5 bg-gray-700" />
          <button
            onClick={() => setShowSidebar(!showSidebar)}
            className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors"
            title={showSidebar ? 'Hide sidebar' : 'Show sidebar'}
          >
            {showSidebar ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
          </button>
          <span className="text-sm font-mono text-gray-400">{sandboxId}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTerminal(!showTerminal)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors ${
              showTerminal ? 'bg-blue-600' : 'bg-gray-800 hover:bg-gray-700'
            }`}
          >
            <Terminal size={14} />
            Terminal
          </button>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors ${
              showPreview ? 'bg-emerald-600' : 'bg-gray-800 hover:bg-gray-700'
            }`}
          >
            <Globe size={14} />
            Preview
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - File Browser */}
        {showSidebar && (
          <aside className="w-64 flex-shrink-0 flex flex-col bg-gray-900 border-r border-gray-800">
            <div className="p-3 border-b border-gray-800">
              <div className="flex items-center gap-2 mb-2">
                <button
                  onClick={navigateUp}
                  disabled={currentPath === '/'}
                  className="p-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  onClick={() => fetchFiles(currentPath)}
                  className="p-1.5 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <RefreshCw size={14} className={filesLoading ? 'animate-spin' : ''} />
                </button>
              </div>
              <div className="text-xs text-gray-500 font-mono truncate">{currentPath}</div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {filesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={16} className="animate-spin text-gray-500" />
                </div>
              ) : (
                <ul className="py-1">
                  {files.map((file) => (
                    <li key={file.path}>
                      <button
                        onClick={() => handleFileClick(file)}
                        className={`w-full px-3 py-1.5 text-left text-sm flex items-center gap-2 hover:bg-gray-800 transition-colors ${
                          selectedFile === file.path ? 'bg-blue-900/30 text-blue-300' : 'text-gray-300'
                        }`}
                      >
                        {getFileIcon(file)}
                        <span className="truncate">{file.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 flex overflow-hidden">
            {/* Editor Panel */}
            <div className={`flex flex-col overflow-hidden ${showPreview && !previewExpanded ? 'flex-1' : previewExpanded ? 'hidden' : 'flex-1'}`}>
              {/* Editor Header */}
              {selectedFile && (
                <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-gray-300 truncate">{selectedFile}</span>
                    {isDirty && <span className="text-xs text-yellow-400">● Modified</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={saveFile}
                      disabled={!isDirty || saving}
                      className="flex items-center gap-1.5 px-3 py-1 text-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:opacity-50 rounded-lg transition-colors"
                    >
                      {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      Save
                    </button>
                    <span className="flex items-center gap-0.5 text-xs text-gray-500">
                      <Command size={10} />S
                    </span>
                  </div>
                </div>
              )}
              
              {/* Editor */}
              <div className="flex-1 overflow-hidden">
                {!selectedFile ? (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <FileText size={48} className="mx-auto mb-3 opacity-30" />
                      <p>Select a file to edit</p>
                    </div>
                  </div>
                ) : editorLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 size={24} className="animate-spin text-gray-500" />
                  </div>
                ) : (
                  <Editor
                    height="100%"
                    language={getLanguage(selectedFile)}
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

            {/* Preview Panel */}
            {showPreview && sandboxUrl && (
              <div className={`flex flex-col border-l border-gray-800 ${previewExpanded ? 'flex-1' : 'w-1/2'}`}>
                <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <Globe size={14} className="text-emerald-400" />
                    <span className="text-xs font-mono text-gray-400 truncate max-w-[200px]">
                      {sandboxUrl.replace('https://', '')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPreviewKey(k => k + 1)}
                      className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors"
                      title="Refresh preview"
                    >
                      <RefreshCw size={14} />
                    </button>
                    <a
                      href={sandboxUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors"
                      title="Open in new tab"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <button
                      onClick={() => setPreviewExpanded(!previewExpanded)}
                      className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors"
                      title={previewExpanded ? 'Minimize' : 'Maximize'}
                    >
                      {previewExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                    </button>
                    <button
                      onClick={() => setShowPreview(false)}
                      className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors"
                      title="Close preview"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <iframe
                  key={previewKey}
                  src={sandboxUrl}
                  className="flex-1 bg-white"
                  title="Preview"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              </div>
            )}
          </div>

          {/* Terminal Panel */}
          {showTerminal && (
            <div className="h-48 flex flex-col border-t border-gray-800 bg-black flex-shrink-0">
              <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800">
                <div className="flex items-center gap-2">
                  <Terminal size={14} className="text-blue-400" />
                  <span className="text-xs text-gray-400">Terminal</span>
                </div>
                <button
                  onClick={() => setShowTerminal(false)}
                  className="p-1 hover:bg-gray-800 rounded transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 font-mono text-sm text-green-400">
                {terminalOutput.map((line, i) => (
                  <div key={i} className="mb-1">{line}</div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  runCommand()
                }}
                className="flex items-center gap-2 px-3 py-2 border-t border-gray-800"
              >
                <span className="text-green-400">$</span>
                <input
                  type="text"
                  value={terminalInput}
                  onChange={(e) => setTerminalInput(e.target.value)}
                  className="flex-1 bg-transparent text-green-400 focus:outline-none font-mono text-sm"
                  placeholder="Enter command..."
                />
                <button
                  type="submit"
                  className="p-1.5 bg-green-600 hover:bg-green-500 rounded-lg transition-colors"
                >
                  <Play size={12} />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-gray-950 text-white">
          <Loader2 size={24} className="animate-spin" />
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  )
}

