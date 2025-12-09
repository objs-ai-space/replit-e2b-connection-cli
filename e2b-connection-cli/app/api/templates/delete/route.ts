import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  try {
    const { templateId } = await request.json()

    if (!templateId) {
      return NextResponse.json(
        { error: 'Template ID is required' },
        { status: 400 }
      )
    }

    // Use E2B CLI to delete the template
    // Using --yes flag to skip confirmation
    const { stdout, stderr } = await execAsync(`npx e2b tpl delete ${templateId} --yes`, {
      env: {
        ...process.env,
        E2B_ACCESS_TOKEN: process.env.E2B_API_KEY || process.env.E2B_ACCESS_TOKEN,
      },
    })

    return NextResponse.json({
      success: true,
      message: `Template ${templateId} deleted successfully`,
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

