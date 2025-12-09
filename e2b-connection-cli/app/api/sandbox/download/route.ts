import { NextRequest, NextResponse } from 'next/server'
import { getSandbox, getSandboxMetadata, getTemplateConfig, storeSandbox } from '../../sandbox-store'
import { Sandbox as BaseSandbox } from 'e2b'

const UPLOAD_ENDPOINT = 'https://purple-bird-9c1e.developer-f79.workers.dev/upload'

interface DownloadRequest {
  sandboxId: string
  // Optional overrides - if not provided, will auto-detect from template or use defaults
  workDir?: string
  excludePatterns?: string[]
  filename?: string
  templateId?: string // Can be provided if not stored (e.g., for reconnected sandboxes)
}

export async function POST(request: NextRequest) {
  try {
    const body: DownloadRequest = await request.json()
    const { sandboxId, workDir: customWorkDir, excludePatterns: customExcludes, filename, templateId: providedTemplateId } = body

    if (!sandboxId) {
      return NextResponse.json(
        { error: 'Sandbox ID is required' },
        { status: 400 }
      )
    }

    // Get sandbox from store or connect to it
    let sandbox = getSandbox(sandboxId)
    let metadata = getSandboxMetadata(sandboxId)
    
    if (!sandbox) {
      // Try to connect
      const apiKey = process.env.E2B_API_KEY
      if (!apiKey) {
        return NextResponse.json(
          { error: 'E2B_API_KEY is not set' },
          { status: 500 }
        )
      }
      
      try {
        sandbox = await BaseSandbox.connect(sandboxId, { apiKey })
        // Store it with provided templateId if available
        storeSandbox(sandboxId, sandbox, providedTemplateId)
        metadata = getSandboxMetadata(sandboxId)
      } catch (connectError) {
        return NextResponse.json(
          { error: 'Sandbox not found. Please reconnect.' },
          { status: 404 }
        )
      }
    }

    // Determine template ID (from metadata, provided, or auto-detect)
    const templateId = metadata?.templateId || providedTemplateId

    // Get template configuration
    const templateConfig = getTemplateConfig(templateId)

    // Use custom values if provided, otherwise use template config
    const workDir = customWorkDir || templateConfig.workDir
    const excludePatterns = customExcludes || templateConfig.excludePatterns
    const outputFilename = filename || 'project.zip'

    // If no template was identified and no custom config provided, 
    // try to auto-detect project type from the filesystem
    let finalExcludes = excludePatterns
    if (!templateId && !customExcludes) {
      finalExcludes = await autoDetectExcludes(sandbox, workDir)
    }

    // Build the exclusion flags for zip command
    const excludeFlags = finalExcludes.map(p => `-x "${p}"`).join(' ')

    // Execute the zip and upload command
    const command = `cd ${workDir} && zip -r ${outputFilename} . ${excludeFlags} && curl -s -X POST ${UPLOAD_ENDPOINT} -F "file=@${outputFilename}" | jq -r '.url'`
    
    let result: { stdout?: string; stderr?: string }
    
    if ('commands' in sandbox && sandbox.commands) {
      // BaseSandbox from 'e2b' package
      result = await sandbox.commands.run(command, { timeoutMs: 120000 })
    } else if ('process' in sandbox && (sandbox as unknown as { process: unknown }).process) {
      // Sandbox from '@e2b/code-interpreter'
      const sandboxAny = sandbox as unknown as { process: { start: (opts: { cmd: string }) => Promise<{ wait: () => Promise<{ stdout?: string; stderr?: string }> }> } }
      const proc = await sandboxAny.process.start({ cmd: command })
      result = await proc.wait()
    } else {
      return NextResponse.json(
        { error: 'Sandbox instance does not support command execution' },
        { status: 500 }
      )
    }

    const stdout = (result.stdout || '').trim()
    const stderr = result.stderr || ''

    // Extract URL from output (should be the last line)
    const lines = stdout.split('\n')
    const downloadUrl = lines[lines.length - 1]

    if (!downloadUrl || !downloadUrl.startsWith('http')) {
      return NextResponse.json(
        { error: `Failed to get download URL. Output: ${stdout}. Stderr: ${stderr}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      downloadUrl,
      sandboxId,
      config: {
        workDir,
        excludePatterns: finalExcludes,
        filename: outputFilename,
        templateId: templateId || 'auto-detected',
      },
    })
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : 'Failed to create download'
    return NextResponse.json(
      { error: errorMsg },
      { status: 500 }
    )
  }
}

/**
 * Auto-detect project type and return appropriate exclude patterns
 * by checking for common project files in the sandbox
 */
async function autoDetectExcludes(
  sandbox: ReturnType<typeof getSandbox>, 
  workDir: string
): Promise<string[]> {
  if (!sandbox) return ['.git/*']

  const baseExcludes = ['.git/*']
  const detectedExcludes: string[] = []

  try {
    // Check what files exist in the directory
    let lsResult: { stdout?: string }
    
    if ('commands' in sandbox && sandbox.commands) {
      lsResult = await sandbox.commands.run(`ls -a ${workDir} 2>/dev/null || echo ""`, { timeoutMs: 5000 })
    } else if ('process' in sandbox && (sandbox as unknown as { process: unknown }).process) {
      const sandboxAny = sandbox as unknown as { process: { start: (opts: { cmd: string }) => Promise<{ wait: () => Promise<{ stdout?: string }> }> } }
      const proc = await sandboxAny.process.start({ cmd: `ls -a ${workDir} 2>/dev/null || echo ""` })
      lsResult = await proc.wait()
    } else {
      return baseExcludes
    }

    const files = (lsResult.stdout || '').split('\n').map(f => f.trim())

    // Detect Node.js/JavaScript project
    if (files.includes('package.json') || files.includes('node_modules')) {
      detectedExcludes.push('node_modules/*', '.npm/*')
    }

    // Detect Next.js project
    if (files.includes('next.config.js') || files.includes('next.config.ts') || files.includes('next.config.mjs') || files.includes('.next')) {
      detectedExcludes.push('.next/cache/*')
    }

    // Detect Python project
    if (files.includes('requirements.txt') || files.includes('setup.py') || files.includes('pyproject.toml')) {
      detectedExcludes.push('venv/*', '__pycache__/*', '.pytest_cache/*', '*.pyc')
    }

    // Detect virtual environment directories
    if (files.includes('venv') || files.includes('.venv') || files.includes('env')) {
      detectedExcludes.push('venv/*', '.venv/*', 'env/*')
    }

    // Detect Rust project
    if (files.includes('Cargo.toml') || files.includes('target')) {
      detectedExcludes.push('target/*')
    }

    // Detect Go project
    if (files.includes('go.mod') || files.includes('go.sum')) {
      detectedExcludes.push('vendor/*')
    }

    // Detect build directories
    if (files.includes('dist')) {
      detectedExcludes.push('dist/*')
    }
    if (files.includes('build')) {
      detectedExcludes.push('build/*')
    }

    // Detect Jupyter notebooks
    if (files.includes('.ipynb_checkpoints')) {
      detectedExcludes.push('.ipynb_checkpoints/*')
    }

  } catch (error) {
    console.warn('Auto-detection failed, using defaults:', error)
  }

  // Combine and deduplicate
  const allExcludes = [...new Set([...baseExcludes, ...detectedExcludes])]
  return allExcludes
}

