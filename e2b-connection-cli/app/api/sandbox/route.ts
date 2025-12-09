import { Sandbox as CodeInterpreterSandbox } from '@e2b/code-interpreter'
import { Sandbox as BaseSandbox } from 'e2b'
import { NextRequest, NextResponse } from 'next/server'
import { storeSandbox, removeSandbox } from '../sandbox-store'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

let sandboxInstance: BaseSandbox | CodeInterpreterSandbox | null = null

export async function POST(request: NextRequest) {
  try {
    const { action, templateId, sandboxId } = await request.json()
    const apiKey = process.env.E2B_API_KEY

    if (action === 'create-from-template') {
      if (!templateId) {
        return NextResponse.json(
          { error: 'Template ID is required' },
          { status: 400 }
        )
      }

      // Use E2B SDK to create sandbox from template
      if (!apiKey) {
        return NextResponse.json(
          { error: 'E2B_API_KEY is not set' },
          { status: 500 }
        )
      }

      try {
        // Use base Sandbox class which supports template parameter
        const sandbox = await BaseSandbox.create(templateId, { apiKey })
        const createdSandboxId = sandbox.sandboxId
        
        // Store the sandbox instance with template ID
        storeSandbox(createdSandboxId, sandbox, templateId)
        sandboxInstance = sandbox

        return NextResponse.json({
          message: 'Sandbox created successfully',
          sandboxId: createdSandboxId,
          templateId,
        })
      } catch (sdkError: unknown) {
        // Fallback to CLI if SDK fails
        console.warn('SDK creation failed, trying CLI:', sdkError)
        
        // Use E2B CLI to create sandbox from template (use npx for Replit environment)
        // The CLI output format: "Terminal connecting to template <templateId> with sandbox ID <sandboxId>"
        const { stdout, stderr } = await execAsync(
          `npx e2b sbx create ${templateId} 2>&1 | head -1`,
          {
            env: {
              ...process.env,
              // Support both E2B_API_KEY and E2B_ACCESS_TOKEN for Replit compatibility
              E2B_ACCESS_TOKEN: process.env.E2B_API_KEY || process.env.E2B_ACCESS_TOKEN,
            },
            maxBuffer: 1024 * 1024,
          }
        )

        // Parse sandbox ID from output
        const fullOutput = stdout + stderr
        const match = fullOutput.match(/sandbox ID (\w+)/i)
        
        if (!match) {
          const sdkErrorMsg = sdkError instanceof Error ? sdkError.message : String(sdkError)
          return NextResponse.json(
            { error: `Failed to extract sandbox ID: ${fullOutput}. SDK error: ${sdkErrorMsg}` },
            { status: 500 }
          )
        }

        const createdSandboxId = match[1]

        // Try to connect using SDK
        try {
          const sandbox = await BaseSandbox.connect(createdSandboxId, { apiKey })
          storeSandbox(createdSandboxId, sandbox, templateId)
          sandboxInstance = sandbox
        } catch (connectError) {
          console.warn('Failed to connect via SDK:', connectError)
        }

        return NextResponse.json({
          message: 'Sandbox created successfully',
          sandboxId: createdSandboxId,
          templateId,
        })
      }
    }

    if (action === 'create') {
      if (sandboxInstance) {
        return NextResponse.json({
          message: 'Sandbox already exists',
          sandboxId: sandboxInstance.sandboxId,
        })
      }

      if (!apiKey) {
        return NextResponse.json(
          { error: 'E2B_API_KEY is not set' },
          { status: 500 }
        )
      }

      const sandbox = await BaseSandbox.create({ apiKey })
      sandboxInstance = sandbox
      storeSandbox(sandbox.sandboxId, sandbox, undefined)

      return NextResponse.json({
        message: 'Sandbox created successfully',
        sandboxId: sandbox.sandboxId,
      })
    }

    if (action === 'connect') {
      if (!sandboxId) {
        return NextResponse.json(
          { error: 'Sandbox ID is required' },
          { status: 400 }
        )
      }

      // Connect to existing sandbox
      if (!apiKey) {
        return NextResponse.json(
          { error: 'E2B_API_KEY is not set' },
          { status: 500 }
        )
      }

      try {
        const sandbox = await BaseSandbox.connect(sandboxId, { apiKey })
        // When connecting to existing sandbox, we don't know the template
        storeSandbox(sandboxId, sandbox, undefined)
        sandboxInstance = sandbox
        
        return NextResponse.json({
          message: 'Connected to sandbox successfully',
          sandboxId: sandbox.sandboxId,
        })
      } catch (error: unknown) {
        const errorMsg = error instanceof Error ? error.message : String(error)
        return NextResponse.json(
          { error: `Failed to connect: ${errorMsg}` },
          { status: 500 }
        )
      }
    }

    if (action === 'close') {
      if (sandboxInstance) {
        const sandboxId = sandboxInstance.sandboxId
        if ('close' in sandboxInstance && typeof sandboxInstance.close === 'function') {
          await sandboxInstance.close()
        }
        removeSandbox(sandboxId)
        sandboxInstance = null
        return NextResponse.json({ message: 'Sandbox closed successfully' })
      }
      return NextResponse.json({ message: 'No sandbox to close' })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : 'Failed to process request'
    return NextResponse.json(
      { error: errorMsg },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    sandboxId: sandboxInstance?.sandboxId || null,
    exists: sandboxInstance !== null,
  })
}
