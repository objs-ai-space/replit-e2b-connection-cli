import { Sandbox as CodeInterpreterSandbox } from '@e2b/code-interpreter'
import { Sandbox as BaseSandbox } from 'e2b'

export type SandboxInstance = BaseSandbox | CodeInterpreterSandbox

export interface SandboxMetadata {
  sandbox: SandboxInstance
  templateId?: string
  createdAt: Date
}

// Store sandbox instances with metadata (in production, use a proper store like Redis)
const sandboxStore = new Map<string, SandboxMetadata>()

export function storeSandbox(
  sandboxId: string, 
  sandbox: SandboxInstance, 
  templateId?: string
) {
  sandboxStore.set(sandboxId, {
    sandbox,
    templateId,
    createdAt: new Date(),
  })
}

export function getSandbox(sandboxId: string): SandboxInstance | undefined {
  return sandboxStore.get(sandboxId)?.sandbox
}

export function getSandboxMetadata(sandboxId: string): SandboxMetadata | undefined {
  return sandboxStore.get(sandboxId)
}

export function removeSandbox(sandboxId: string) {
  sandboxStore.delete(sandboxId)
}

// Template configurations for download
// Maps template IDs (or patterns) to their specific settings
export interface TemplateConfig {
  workDir: string
  excludePatterns: string[]
  description?: string
}

// Known template configurations
// Keys can be exact templateId or a pattern to match
export const TEMPLATE_CONFIGS: Record<string, TemplateConfig> = {
  // Next.js templates
  'nextjs-basic': {
    workDir: '/home/user',
    excludePatterns: ['node_modules/*', '.npm/*', '.next/cache/*', '.git/*'],
    description: 'Next.js basic template',
  },
  'nextjs-developer': {
    workDir: '/home/user',
    excludePatterns: ['node_modules/*', '.npm/*', '.next/cache/*', '.git/*'],
    description: 'Next.js developer template',
  },
  // React templates
  'react-ui-container': {
    workDir: '/home/user',
    excludePatterns: ['node_modules/*', '.npm/*', 'dist/*', 'build/*', '.git/*'],
    description: 'React UI container template',
  },
  // Python templates
  'python': {
    workDir: '/home/user',
    excludePatterns: ['venv/*', '__pycache__/*', '.pytest_cache/*', '*.pyc', '.git/*'],
    description: 'Python template',
  },
  'python-flask': {
    workDir: '/home/user',
    excludePatterns: ['venv/*', '__pycache__/*', '.pytest_cache/*', '*.pyc', '.git/*'],
    description: 'Python Flask template',
  },
  'python-django': {
    workDir: '/home/user',
    excludePatterns: ['venv/*', '__pycache__/*', '.pytest_cache/*', '*.pyc', 'staticfiles/*', '.git/*'],
    description: 'Python Django template',
  },
  // Code interpreter (Jupyter-style)
  'code-interpreter': {
    workDir: '/home/user',
    excludePatterns: ['.ipynb_checkpoints/*', '__pycache__/*', '.git/*'],
    description: 'Code interpreter template',
  },
  // Node.js generic
  'nodejs': {
    workDir: '/home/user',
    excludePatterns: ['node_modules/*', '.npm/*', 'dist/*', '.git/*'],
    description: 'Node.js template',
  },
  // Go templates
  'golang': {
    workDir: '/home/user',
    excludePatterns: ['vendor/*', 'bin/*', '.git/*'],
    description: 'Go template',
  },
  // Rust templates
  'rust': {
    workDir: '/home/user',
    excludePatterns: ['target/*', '.git/*'],
    description: 'Rust template',
  },
  // Base/default E2B sandbox
  'base': {
    workDir: '/home/user',
    excludePatterns: ['.git/*'],
    description: 'Base E2B sandbox',
  },
}

// Default configuration for unknown templates
export const DEFAULT_TEMPLATE_CONFIG: TemplateConfig = {
  workDir: '/home/user',
  excludePatterns: ['.git/*'],
  description: 'Default configuration',
}

/**
 * Get template config by exact match or pattern matching
 */
export function getTemplateConfig(templateId?: string): TemplateConfig {
  if (!templateId) {
    return DEFAULT_TEMPLATE_CONFIG
  }

  // Exact match
  if (TEMPLATE_CONFIGS[templateId]) {
    return TEMPLATE_CONFIGS[templateId]
  }

  // Pattern matching (check if templateId contains known patterns)
  const templateLower = templateId.toLowerCase()
  
  if (templateLower.includes('nextjs') || templateLower.includes('next-')) {
    return TEMPLATE_CONFIGS['nextjs-basic']
  }
  if (templateLower.includes('react')) {
    return TEMPLATE_CONFIGS['react-ui-container']
  }
  if (templateLower.includes('python') || templateLower.includes('flask') || templateLower.includes('django')) {
    return TEMPLATE_CONFIGS['python']
  }
  if (templateLower.includes('node') || templateLower.includes('express')) {
    return TEMPLATE_CONFIGS['nodejs']
  }
  if (templateLower.includes('go') || templateLower.includes('golang')) {
    return TEMPLATE_CONFIGS['golang']
  }
  if (templateLower.includes('rust') || templateLower.includes('cargo')) {
    return TEMPLATE_CONFIGS['rust']
  }
  if (templateLower.includes('interpreter') || templateLower.includes('jupyter')) {
    return TEMPLATE_CONFIGS['code-interpreter']
  }

  return DEFAULT_TEMPLATE_CONFIG
}
