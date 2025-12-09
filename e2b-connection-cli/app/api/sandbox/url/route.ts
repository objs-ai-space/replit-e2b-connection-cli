import { NextRequest, NextResponse } from 'next/server'
import { getSandbox } from '../../sandbox-store'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sandboxId = searchParams.get('sandboxId')
    const port = searchParams.get('port') || '3000'

    if (!sandboxId) {
      return NextResponse.json(
        { error: 'Sandbox ID is required' },
        { status: 400 }
      )
    }

    // Get sandbox from store
    const sandbox = getSandbox(sandboxId)
    
    if (!sandbox) {
      return NextResponse.json(
        { error: 'Sandbox not found. Please reconnect.' },
        { status: 404 }
      )
    }

    // Get host for the specified port
    let host: string
    if ('getHost' in sandbox && typeof sandbox.getHost === 'function') {
      host = sandbox.getHost(parseInt(port, 10))
    } else {
      return NextResponse.json(
        { error: 'Sandbox instance does not support getHost()' },
        { status: 500 }
      )
    }

    const url = `https://${host}`
    
    return NextResponse.json({
      url,
      host,
      port: parseInt(port, 10),
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to get sandbox URL' },
      { status: 500 }
    )
  }
}

