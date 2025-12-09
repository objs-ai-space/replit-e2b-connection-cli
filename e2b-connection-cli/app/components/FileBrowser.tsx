'use client'

import { useState, useEffect } from 'react'
import { Folder, File, FileJson, FileCode, FileText, ChevronUp, RefreshCw, Globe, Hash, Palette, Settings, Code2 } from 'lucide-react'

interface FileEntry {
  name: string
  type: 'file' | 'dir'
  path: string
}

interface FileBrowserProps {
  sandboxId: string
  onFileSelect: (path: string) => void
  selectedFile: string | null
}

export default function FileBrowser({ sandboxId, onFileSelect, selectedFile }: FileBrowserProps) {
  const [currentPath, setCurrentPath] = useState('/home/user')
  const [files, setFiles] = useState<FileEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchFiles(currentPath)
  }, [currentPath, sandboxId])

  const fetchFiles = async (path: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/files?sandboxId=${sandboxId}&path=${encodeURIComponent(path)}&action=list`)
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to list files')
      }
      const data = await response.json()
      
      // Transform files to include full path
      const fileList: FileEntry[] = (data.files || []).map((file: { name: string; type: string }) => ({
        name: file.name,
        type: file.type === 'dir' ? 'dir' : 'file',
        path: path === '/' ? `/${file.name}` : `${path}/${file.name}`,
      }))
      
      // Sort: directories first, then files alphabetically
      fileList.sort((a, b) => {
        if (a.type === 'dir' && b.type !== 'dir') return -1
        if (a.type !== 'dir' && b.type === 'dir') return 1
        return a.name.localeCompare(b.name)
      })
      
      setFiles(fileList)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      setFiles([])
    } finally {
      setLoading(false)
    }
  }

  const handleFileClick = (file: FileEntry) => {
    if (file.type === 'dir') {
      setCurrentPath(file.path)
    } else {
      onFileSelect(file.path)
    }
  }

  const navigateUp = () => {
    const parentPath = currentPath.split('/').slice(0, -1).join('/') || '/'
    setCurrentPath(parentPath)
  }

  const getFileIcon = (file: FileEntry) => {
    if (file.type === 'dir') {
      return <Folder size={14} className="text-yellow-400" />
    }
    
    const ext = file.name.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'js':
      case 'jsx':
        return <FileCode size={14} className="text-yellow-300" />
      case 'ts':
      case 'tsx':
        return <Code2 size={14} className="text-blue-400" />
      case 'json':
        return <FileJson size={14} className="text-amber-400" />
      case 'md':
        return <FileText size={14} className="text-gray-400" />
      case 'css':
      case 'scss':
        return <Palette size={14} className="text-pink-400" />
      case 'html':
        return <Globe size={14} className="text-orange-400" />
      case 'py':
        return <Hash size={14} className="text-green-400" />
      case 'sh':
      case 'bash':
        return <Settings size={14} className="text-gray-400" />
      case 'yml':
      case 'yaml':
        return <Settings size={14} className="text-purple-400" />
      default:
        return <File size={14} className="text-gray-400" />
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-700">
      <div className="p-3 border-b border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={navigateUp}
            disabled={currentPath === '/'}
            className="p-1.5 text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors"
            title="Go up"
          >
            <ChevronUp size={14} />
          </button>
          <button
            onClick={() => fetchFiles(currentPath)}
            className="p-1.5 text-sm bg-gray-700 hover:bg-gray-600 rounded transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
        <div className="text-xs text-gray-400 font-mono truncate" title={currentPath}>
          {currentPath}
        </div>
      </div>

      {error && (
        <div className="p-2 text-xs text-red-400 bg-red-900/20">
          {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-gray-400 text-sm">Loading...</div>
        ) : files.length === 0 ? (
          <div className="p-4 text-center text-gray-400 text-sm">Empty directory</div>
        ) : (
          <ul className="py-1">
            {files.map((file) => (
              <li key={file.path}>
                <button
                  onClick={() => handleFileClick(file)}
                  className={`w-full px-3 py-1.5 text-left text-sm flex items-center gap-2 hover:bg-gray-800 transition-colors ${
                    selectedFile === file.path ? 'bg-blue-900/50 text-blue-300' : 'text-gray-300'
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
    </div>
  )
}
