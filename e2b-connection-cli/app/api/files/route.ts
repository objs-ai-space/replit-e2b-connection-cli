import { NextRequest, NextResponse } from 'next/server'
import { getSandbox } from '../sandbox-store'

// GET - List files or read file content
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sandboxId = searchParams.get('sandboxId')
    const path = searchParams.get('path') || '/'
    const action = searchParams.get('action') || 'list' // 'list' or 'read'

    if (!sandboxId) {
      return NextResponse.json(
        { error: 'Sandbox ID is required' },
        { status: 400 }
      )
    }

    const sandbox = getSandbox(sandboxId)
    
    if (!sandbox) {
      return NextResponse.json(
        { error: 'Sandbox not found. Please reconnect.' },
        { status: 404 }
      )
    }

    if (!('files' in sandbox) || !sandbox.files) {
      return NextResponse.json(
        { error: 'Sandbox does not support file operations' },
        { status: 500 }
      )
    }

    if (action === 'read') {
      // Read file content
      const content = await sandbox.files.read(path)
      return NextResponse.json({ 
        content,
        path,
      })
    } else {
      // List files in directory
      const files = await sandbox.files.list(path)
      return NextResponse.json({ 
        files,
        path,
      })
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

// POST - Write file content
export async function POST(request: NextRequest) {
  try {
    const { sandboxId, path, content } = await request.json()

    if (!sandboxId) {
      return NextResponse.json(
        { error: 'Sandbox ID is required' },
        { status: 400 }
      )
    }

    if (!path) {
      return NextResponse.json(
        { error: 'File path is required' },
        { status: 400 }
      )
    }

    const sandbox = getSandbox(sandboxId)
    
    if (!sandbox) {
      return NextResponse.json(
        { error: 'Sandbox not found. Please reconnect.' },
        { status: 404 }
      )
    }

    if (!('files' in sandbox) || !sandbox.files) {
      return NextResponse.json(
        { error: 'Sandbox does not support file operations' },
        { status: 500 }
      )
    }

    // Write file content
    await sandbox.files.write(path, content || '')
    
    return NextResponse.json({ 
      success: true,
      message: `File ${path} saved successfully`,
      path,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

