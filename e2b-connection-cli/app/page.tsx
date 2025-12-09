'use client'

import { useState } from 'react'
import TemplatesList from './components/TemplatesList'
import SandboxesList from './components/SandboxesList'
import Link from 'next/link'
import { Layers, Box } from 'lucide-react'

export default function Home() {
  const [activeTab, setActiveTab] = useState<'templates' | 'sandboxes'>('templates')

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white font-sans overflow-hidden">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      <main className="relative flex flex-col w-full max-w-7xl mx-auto h-full p-6">
        {/* Header with Tabs in Same Row */}
        <header className="flex items-center justify-between mb-6 flex-shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
                Dashboard
              </h1>
              <p className="text-xs text-gray-500">Manage your cloud sandboxes</p>
            </div>
            <div className="w-px h-8 bg-gray-700" />
            {/* Tab Navigation */}
            <div className="flex gap-1 p-1 bg-gray-800/50 rounded-xl border border-gray-700/50">
              <button
                onClick={() => setActiveTab('templates')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'templates'
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <Layers size={16} />
                Templates
              </button>
              <button
                onClick={() => setActiveTab('sandboxes')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'sandboxes'
                    ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <Box size={16} />
                Sandboxes
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 min-h-0 overflow-hidden bg-gray-900/30 rounded-2xl border border-gray-800/50 p-6">
          {activeTab === 'templates' ? <TemplatesList /> : <SandboxesList />}
        </div>

        {/* Footer */}
        <footer className="flex-shrink-0 pt-4 text-center text-xs text-gray-600">
          Powered by E2B · Secure Cloud Sandboxes
        </footer>
      </main>
    </div>
  )
}
