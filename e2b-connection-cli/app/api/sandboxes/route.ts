import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function GET(request: NextRequest) {
  try {
    // Proxy through E2B CLI to use the user's stored authentication
    const { stdout, stderr } = await execAsync('npx e2b sbx ls --format json', {
      env: {
        ...process.env,
        E2B_ACCESS_TOKEN: process.env.E2B_API_KEY || process.env.E2B_ACCESS_TOKEN,
      },
    })

    if (stderr && !stdout) {
      return NextResponse.json(
        { error: `CLI error: ${stderr}` },
        { status: 500 }
      )
    }

    // Parse the JSON output from CLI
    let sandboxes
    try {
      sandboxes = JSON.parse(stdout.trim())
    } catch (parseError) {
      return NextResponse.json(
        { error: `Failed to parse CLI output: ${stdout}` },
        { status: 500 }
      )
    }

    // Ensure sandboxes is an array
    const sandboxesArray = Array.isArray(sandboxes) ? sandboxes : [sandboxes]
    
    return NextResponse.json({ sandboxes: sandboxesArray })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch sandboxes' },
      { status: 500 }
    )
  }
}

