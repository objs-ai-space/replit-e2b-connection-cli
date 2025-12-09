import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import { removeSandbox } from '../../sandbox-store'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  try {
    const { sandboxId } = await request.json()

    if (!sandboxId) {
      return NextResponse.json(
        { error: 'Sandbox ID is required' },
        { status: 400 }
      )
    }

    // Use E2B CLI to kill the sandbox
    const { stdout, stderr } = await execAsync(`npx e2b sbx kill ${sandboxId}`, {
      env: {
        ...process.env,
        E2B_ACCESS_TOKEN: process.env.E2B_API_KEY || process.env.E2B_ACCESS_TOKEN,
      },
    })

    // Remove from local store
    removeSandbox(sandboxId)

    return NextResponse.json({
      success: true,
      message: `Sandbox ${sandboxId} killed successfully`,
      output: stdout + stderr,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

