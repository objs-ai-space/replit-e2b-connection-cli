import { NextRequest, NextResponse } from 'next/server'
import { getSandbox } from '../sandbox-store'

export async function POST(request: NextRequest) {
  try {
    const { command, sandboxId } = await request.json()

    if (!command) {
      return NextResponse.json({ error: 'Command is required' }, { status: 400 })
    }

    if (!sandboxId) {
      return NextResponse.json({ error: 'Sandbox ID is required' }, { status: 400 })
    }

    // Get sandbox from store
    const sandbox = getSandbox(sandboxId)
    
    if (!sandbox) {
      return NextResponse.json(
        { error: 'Sandbox not found. Please reconnect.' },
        { status: 404 }
      )
    }

    // Execute command in sandbox
    // BaseSandbox uses commands.run(), code-interpreter Sandbox uses process.start()
    let result: any
    
    if ('commands' in sandbox && sandbox.commands) {
      // BaseSandbox from 'e2b' package
      result = await sandbox.commands.run(command)
    } else if ('process' in sandbox && sandbox.process) {
      // Sandbox from '@e2b/code-interpreter'
      // Use any type assertion to access process property
      const sandboxAny = sandbox as any
      const proc = await sandboxAny.process.start({ cmd: command })
      result = await proc.wait()
    } else {
      return NextResponse.json(
        { error: 'Sandbox instance does not support command execution' },
        { status: 500 }
      )
    }
    
    // Combine stdout and stderr
    const stdout = result.stdout || ''
    const stderr = result.stderr || ''
    const combinedOutput = stdout + (stderr ? `\n${stderr}` : '')
    
    return NextResponse.json({
      output: combinedOutput || 'Command executed',
      exitCode: result.exitCode || 0,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to execute command' },
      { status: 500 }
    )
  }
}

