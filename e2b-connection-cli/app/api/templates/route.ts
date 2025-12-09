import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function GET(request: NextRequest) {
  try {
    // Proxy through E2B CLI to use the user's stored authentication
    // This uses the credentials from `e2b auth login`
    const { stdout, stderr } = await execAsync('npx e2b tpl ls --format json', {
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
    let templates
    try {
      templates = JSON.parse(stdout.trim())
    } catch (parseError) {
      return NextResponse.json(
        { error: `Failed to parse CLI output: ${stdout}` },
        { status: 500 }
      )
    }

    // Ensure templates is an array
    const templatesArray = Array.isArray(templates) ? templates : [templates]
    
    return NextResponse.json({ templates: templatesArray })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch templates' },
      { status: 500 }
    )
  }
}

