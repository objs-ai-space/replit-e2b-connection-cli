'use client'

import { Suspense, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

function TerminalContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    const sandboxId = searchParams?.get('sandboxId')
    if (sandboxId) {
      router.replace(`/workspace?sandboxId=${sandboxId}`)
    } else {
      router.replace('/workspace')
    }
  }, [searchParams, router])

  return (
    <div className="flex h-screen items-center justify-center bg-gray-950 text-white">
      <div className="text-center">
        <Loader2 size={32} className="mx-auto mb-3 animate-spin text-blue-400" />
        <div>Redirecting to workspace...</div>
      </div>
    </div>
  )
}

export default function TerminalPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-gray-950 text-white">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto mb-3 animate-spin text-blue-400" />
          <div>Loading...</div>
        </div>
      </div>
    }>
      <TerminalContent />
    </Suspense>
  )
}
