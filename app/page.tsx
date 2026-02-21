'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  FiSend,
  FiPlus,
  FiChevronRight,
  FiChevronLeft,
  FiCheck,
  FiX,
  FiAlertTriangle,
  FiDownload,
  FiClock,
  FiActivity,
  FiBook,
  FiTerminal,
  FiZap,
  FiAlertCircle,
  FiTrash2,
  FiChevronDown,
  FiChevronUp,
  FiCode,
  FiExternalLink,
  FiServer,
  FiLock,
  FiDatabase,
} from 'react-icons/fi'
import { VscCode } from 'react-icons/vsc'

// ============================================================
// CONSTANTS
// ============================================================
const MANAGER_AGENT_ID = '699957d593fc697812ccaed4'
const HISTORY_KEY = 'api-integration-history'

// ============================================================
// TYPES
// ============================================================
interface Endpoint {
  method?: string
  path?: string
  description?: string
  headers?: string
  parameters?: string
  request_body?: string
  response_schema?: string
}

interface SpecParsing {
  api_name?: string
  base_url?: string
  auth_type?: string
  endpoints?: Endpoint[]
  summary?: string
}

interface TestResult {
  endpoint?: string
  method?: string
  test_name?: string
  status?: string
  expected_code?: string
  details?: string
  failure_reason?: string
}

interface Testing {
  test_summary?: string
  total_tests?: string
  passed?: string
  failed?: string
  warnings?: string
  test_results?: TestResult[]
  recommendations?: string
}

interface ErrorItem {
  category?: string
  severity?: string
  title?: string
  description?: string
  root_cause?: string
  resolution_steps?: string
  related_endpoint?: string
  http_status?: string
}

interface ErrorAnalysis {
  error_summary?: string
  total_issues?: string
  critical_count?: string
  warning_count?: string
  info_count?: string
  errors?: ErrorItem[]
  overall_health?: string
}

interface Documentation {
  title?: string
  overview?: string
  authentication_guide?: string
  endpoint_reference?: string
  error_handling_guide?: string
  code_examples?: string
  best_practices?: string
  full_markdown?: string
}

interface WorkflowResponse {
  workflow_status?: string
  spec_parsing?: SpecParsing
  testing?: Testing
  error_analysis?: ErrorAnalysis
  documentation?: Documentation
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  workflowData?: WorkflowResponse | null
  isLoading?: boolean
}

interface HistoryEntry {
  id: string
  apiName: string
  timestamp: string
  status: 'success' | 'error' | 'warning'
  messages: ChatMessage[]
  workflowData?: WorkflowResponse | null
}

// ============================================================
// SAMPLE DATA
// ============================================================
const SAMPLE_WORKFLOW_DATA: WorkflowResponse = {
  workflow_status: 'completed',
  spec_parsing: {
    api_name: 'Stripe Payment API',
    base_url: 'https://api.stripe.com/v1',
    auth_type: 'Bearer Token (API Key)',
    endpoints: [
      { method: 'GET', path: '/customers', description: 'List all customers with pagination support', headers: 'Authorization: Bearer sk_test_...', parameters: 'limit, starting_after, email', request_body: 'N/A', response_schema: '{ data: Customer[], has_more: boolean }' },
      { method: 'POST', path: '/customers', description: 'Create a new customer record', headers: 'Authorization: Bearer sk_test_..., Content-Type: application/x-www-form-urlencoded', parameters: 'N/A', request_body: '{ email, name, description, metadata }', response_schema: '{ id, object, email, name, created }' },
      { method: 'GET', path: '/charges', description: 'Retrieve a list of charges', headers: 'Authorization: Bearer sk_test_...', parameters: 'limit, customer, created', request_body: 'N/A', response_schema: '{ data: Charge[], has_more: boolean }' },
      { method: 'POST', path: '/charges', description: 'Create a new charge', headers: 'Authorization: Bearer sk_test_...', parameters: 'N/A', request_body: '{ amount, currency, source, description }', response_schema: '{ id, amount, currency, status }' },
      { method: 'DELETE', path: '/customers/:id', description: 'Delete a customer by ID', headers: 'Authorization: Bearer sk_test_...', parameters: 'id (path)', request_body: 'N/A', response_schema: '{ id, object, deleted: true }' },
      { method: 'PUT', path: '/customers/:id', description: 'Update customer details', headers: 'Authorization: Bearer sk_test_...', parameters: 'id (path)', request_body: '{ email?, name?, metadata? }', response_schema: '{ id, object, email, name }' },
    ],
    summary: 'Stripe Payment API v1 provides a comprehensive RESTful interface for payment processing, customer management, and charge operations. The API uses Bearer token authentication and returns JSON responses with consistent error handling patterns.',
  },
  testing: {
    test_summary: 'Comprehensive endpoint testing completed across all 6 endpoints. Most endpoints return expected responses with proper authentication.',
    total_tests: '18',
    passed: '14',
    failed: '2',
    warnings: '2',
    test_results: [
      { endpoint: '/customers', method: 'GET', test_name: 'List customers with valid auth', status: 'passed', expected_code: '200', details: 'Returns paginated list of customers', failure_reason: '' },
      { endpoint: '/customers', method: 'POST', test_name: 'Create customer with valid data', status: 'passed', expected_code: '201', details: 'Customer created successfully', failure_reason: '' },
      { endpoint: '/charges', method: 'GET', test_name: 'List charges with filter', status: 'passed', expected_code: '200', details: 'Filtered results returned correctly', failure_reason: '' },
      { endpoint: '/charges', method: 'POST', test_name: 'Create charge without source', status: 'failed', expected_code: '400', details: 'Missing required field: source', failure_reason: 'API returns 402 instead of expected 400 for missing payment source' },
      { endpoint: '/customers/:id', method: 'DELETE', test_name: 'Delete non-existent customer', status: 'warning', expected_code: '404', details: 'Returns 200 with deleted: false instead of 404', failure_reason: '' },
      { endpoint: '/customers/:id', method: 'PUT', test_name: 'Update with invalid email', status: 'failed', expected_code: '400', details: 'Validation error not properly returned', failure_reason: 'API accepts invalid email format without validation' },
    ],
    recommendations: '1. Add input validation for email fields on the POST /customers endpoint.\n2. Review HTTP status code mapping for charge creation errors.\n3. Consider returning 404 for operations on non-existent resources.\n4. Add rate limiting headers to all responses.',
  },
  error_analysis: {
    error_summary: 'Analysis identified 5 issues across the API integration. 1 critical issue related to payment processing, 2 warnings about data validation, and 2 informational notes about best practices.',
    total_issues: '5',
    critical_count: '1',
    warning_count: '2',
    info_count: '2',
    errors: [
      { category: 'Payment Processing', severity: 'critical', title: 'Incorrect HTTP status for payment failures', description: 'The /charges endpoint returns 402 Payment Required instead of 400 Bad Request when the source parameter is missing.', root_cause: 'The API incorrectly maps missing parameters to payment-specific error codes rather than generic validation errors.', resolution_steps: '1. Update error handler to check for missing required fields before processing payment.\n2. Return 400 with clear error message for missing parameters.\n3. Reserve 402 for actual payment processing failures.', related_endpoint: 'POST /charges', http_status: '402' },
      { category: 'Data Validation', severity: 'warning', title: 'No email format validation on customer creation', description: 'The POST /customers endpoint accepts any string as an email address without format validation.', root_cause: 'Input validation middleware does not include email format checking.', resolution_steps: '1. Add email regex validation to the customer creation handler.\n2. Return 422 Unprocessable Entity for invalid email formats.', related_endpoint: 'POST /customers', http_status: '200' },
      { category: 'Resource Management', severity: 'warning', title: 'Soft delete returns misleading status code', description: 'DELETE /customers/:id returns 200 with deleted:false for non-existent resources instead of 404.', root_cause: 'The delete handler uses a soft-delete pattern that always returns 200 regardless of whether the resource exists.', resolution_steps: '1. Check resource existence before attempting delete.\n2. Return 404 Not Found for non-existent resources.', related_endpoint: 'DELETE /customers/:id', http_status: '200' },
      { category: 'Security', severity: 'info', title: 'Consider adding request signing', description: 'API currently relies solely on Bearer token authentication. Adding request signing would provide an additional security layer.', root_cause: 'N/A - Enhancement suggestion', resolution_steps: '1. Implement HMAC-SHA256 request signing.\n2. Add signature verification middleware.', related_endpoint: 'All endpoints', http_status: 'N/A' },
      { category: 'Performance', severity: 'info', title: 'Missing cache headers on GET endpoints', description: 'GET endpoints do not include Cache-Control or ETag headers, which could improve client-side performance.', root_cause: 'Cache headers not configured in response middleware.', resolution_steps: '1. Add Cache-Control headers with appropriate max-age.\n2. Implement ETag generation for GET responses.', related_endpoint: 'GET /customers, GET /charges', http_status: 'N/A' },
    ],
    overall_health: 'Fair - The API is functional but has one critical issue with payment error handling and several areas for improvement in validation and resource management.',
  },
  documentation: {
    title: 'Stripe Payment API Integration Guide',
    overview: 'This guide covers integration with the Stripe Payment API v1, including authentication, endpoint usage, error handling, and best practices for production deployments.',
    authentication_guide: '## Authentication\n\nAll API requests require a Bearer token in the Authorization header:\n\n```\nAuthorization: Bearer sk_test_your_api_key\n```\n\nObtain your API key from the Stripe Dashboard under Developers > API Keys.',
    endpoint_reference: '## Endpoints\n\n### GET /customers\nRetrieve a paginated list of customers.\n\n### POST /customers\nCreate a new customer with email, name, and metadata.\n\n### GET /charges\nList charges with optional filters.\n\n### POST /charges\nCreate a new charge against a payment source.',
    error_handling_guide: '## Error Handling\n\nThe API returns standard HTTP status codes:\n- **200** - Success\n- **400** - Bad Request\n- **401** - Unauthorized\n- **404** - Not Found\n- **500** - Internal Server Error',
    code_examples: '## Code Examples\n\n### cURL\n```bash\ncurl -X GET https://api.stripe.com/v1/customers \\\n  -H "Authorization: Bearer sk_test_..." \\\n  -d limit=10\n```\n\n### JavaScript\n```javascript\nconst response = await fetch("https://api.stripe.com/v1/customers", {\n  headers: { "Authorization": "Bearer sk_test_..." }\n});\nconst data = await response.json();\n```',
    best_practices: '## Best Practices\n\n1. Always use HTTPS for API calls\n2. Store API keys securely using environment variables\n3. Implement retry logic with exponential backoff\n4. Monitor rate limit headers in responses\n5. Use idempotency keys for POST requests',
    full_markdown: '# Stripe Payment API Integration Guide\n\n## Overview\nThis guide covers integration with the Stripe Payment API v1.\n\n## Authentication\nAll requests require Bearer token authentication.\n\n```\nAuthorization: Bearer sk_test_your_api_key\n```\n\n## Endpoints\n\n### GET /customers\nRetrieve customers list.\n\n### POST /customers\nCreate a new customer.\n\n### GET /charges\nList charges.\n\n### POST /charges\nCreate a new charge.\n\n## Error Handling\nStandard HTTP status codes are used.\n\n## Best Practices\n1. Use HTTPS\n2. Store keys securely\n3. Implement retries\n4. Monitor rate limits',
  },
}

const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'I need to integrate with the Stripe Payment API. Here is the base URL: https://api.stripe.com/v1. It uses Bearer token auth and has endpoints for customers and charges management.',
    timestamp: new Date(Date.now() - 120000).toISOString(),
  },
  {
    id: 'sample-2',
    role: 'assistant',
    content: 'Integration workflow completed successfully for the **Stripe Payment API**.\n\n### Summary\n- **6 endpoints** parsed and catalogued\n- **18 tests** executed: 14 passed, 2 failed, 2 warnings\n- **5 issues** identified (1 critical, 2 warnings, 2 info)\n- **Full documentation** generated and ready for download\n\nCheck the results panel on the right for detailed breakdowns across all workflow stages.',
    timestamp: new Date(Date.now() - 60000).toISOString(),
    workflowData: SAMPLE_WORKFLOW_DATA,
  },
]

// ============================================================
// HELPERS
// ============================================================
function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso
  }
}

function getMethodColor(method?: string): string {
  const m = (method ?? '').toUpperCase()
  switch (m) {
    case 'GET': return 'bg-green-500/20 text-green-400 border-green-500/30'
    case 'POST': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    case 'PUT': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
    case 'DELETE': return 'bg-red-500/20 text-red-400 border-red-500/30'
    case 'PATCH': return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
    default: return 'bg-muted text-muted-foreground border-border'
  }
}

function getSeverityColor(severity?: string): string {
  const s = (severity ?? '').toLowerCase()
  switch (s) {
    case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30'
    case 'warning': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
    case 'info': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    default: return 'bg-muted text-muted-foreground border-border'
  }
}

function getSeverityIcon(severity?: string) {
  const s = (severity ?? '').toLowerCase()
  switch (s) {
    case 'critical': return <FiX className="w-4 h-4 text-red-400" />
    case 'warning': return <FiAlertTriangle className="w-4 h-4 text-yellow-400" />
    case 'info': return <FiAlertCircle className="w-4 h-4 text-blue-400" />
    default: return <FiAlertCircle className="w-4 h-4 text-muted-foreground" />
  }
}

function getStatusIcon(status?: string) {
  const s = (status ?? '').toLowerCase()
  if (s === 'passed' || s === 'pass' || s === 'success') return <FiCheck className="w-4 h-4 text-green-400" />
  if (s === 'failed' || s === 'fail' || s === 'error') return <FiX className="w-4 h-4 text-red-400" />
  if (s === 'warning' || s === 'warn') return <FiAlertTriangle className="w-4 h-4 text-yellow-400" />
  return <FiActivity className="w-4 h-4 text-muted-foreground" />
}

function getStatusBadge(status: string) {
  const s = status.toLowerCase()
  if (s === 'success' || s === 'completed') return <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/30 text-xs"><FiCheck className="w-3 h-3 mr-1" />OK</Badge>
  if (s === 'error' || s === 'failed') return <Badge variant="outline" className="bg-red-500/20 text-red-400 border-red-500/30 text-xs"><FiX className="w-3 h-3 mr-1" />Fail</Badge>
  return <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs"><FiAlertTriangle className="w-3 h-3 mr-1" />Warn</Badge>
}

// ============================================================
// MARKDOWN RENDERER
// ============================================================
function formatInline(text: string): React.ReactNode {
  const boldParts = text.split(/\*\*(.*?)\*\*/g)
  if (boldParts.length > 1) {
    return boldParts.map((part, i) =>
      i % 2 === 1 ? (
        <strong key={i} className="font-semibold text-foreground">{part}</strong>
      ) : (
        <span key={i}>{formatCode(part)}</span>
      )
    )
  }
  return formatCode(text)
}

function formatCode(text: string): React.ReactNode {
  const codeParts = text.split(/`([^`]+)`/g)
  if (codeParts.length === 1) return text
  return codeParts.map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="px-1.5 py-0.5 rounded bg-secondary font-mono text-xs text-primary">{part}</code>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string): React.ReactNode {
  if (!text) return null
  const lines = text.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++
      elements.push(
        <div key={elements.length} className="my-3 rounded-lg overflow-hidden border border-border">
          {lang && (
            <div className="px-3 py-1.5 bg-secondary/50 text-xs text-muted-foreground font-mono flex items-center gap-2">
              <FiCode className="w-3 h-3" />
              {lang}
            </div>
          )}
          <pre className="p-3 bg-[hsl(231,18%,11%)] overflow-x-auto">
            <code className="text-xs font-mono text-foreground leading-relaxed">{codeLines.join('\n')}</code>
          </pre>
        </div>
      )
      continue
    }

    if (line.startsWith('### ')) {
      elements.push(<h4 key={elements.length} className="font-semibold text-sm mt-4 mb-1.5 text-foreground">{formatInline(line.slice(4))}</h4>)
    } else if (line.startsWith('## ')) {
      elements.push(<h3 key={elements.length} className="font-semibold text-base mt-4 mb-1.5 text-foreground">{formatInline(line.slice(3))}</h3>)
    } else if (line.startsWith('# ')) {
      elements.push(<h2 key={elements.length} className="font-bold text-lg mt-5 mb-2 text-foreground">{formatInline(line.slice(2))}</h2>)
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(<li key={elements.length} className="ml-4 list-disc text-sm text-foreground/90">{formatInline(line.slice(2))}</li>)
    } else if (/^\d+\.\s/.test(line)) {
      elements.push(<li key={elements.length} className="ml-4 list-decimal text-sm text-foreground/90">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>)
    } else if (!line.trim()) {
      elements.push(<div key={elements.length} className="h-2" />)
    } else {
      elements.push(<p key={elements.length} className="text-sm text-foreground/90 leading-relaxed">{formatInline(line)}</p>)
    }
    i++
  }

  return <div className="space-y-1">{elements}</div>
}

// ============================================================
// ERROR BOUNDARY
// ============================================================
class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// SUB-COMPONENTS
// ============================================================
function LoadingSkeleton() {
  return (
    <div className="flex gap-3 max-w-[85%]">
      <div className="w-8 h-8 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center">
        <FiActivity className="w-4 h-4 text-primary animate-pulse" />
      </div>
      <div className="flex-1 space-y-3 p-4 rounded-xl bg-card border border-border shadow-lg shadow-black/20">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="text-sm text-primary font-medium">Processing your integration...</span>
        </div>
        <Skeleton className="h-4 w-full bg-muted" />
        <Skeleton className="h-4 w-3/4 bg-muted" />
        <Skeleton className="h-4 w-5/6 bg-muted" />
        <div className="flex gap-2 mt-2">
          <Skeleton className="h-6 w-20 rounded-full bg-muted" />
          <Skeleton className="h-6 w-24 rounded-full bg-muted" />
          <Skeleton className="h-6 w-16 rounded-full bg-muted" />
        </div>
      </div>
    </div>
  )
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  if (message.isLoading) {
    return <LoadingSkeleton />
  }

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''} max-w-[85%] ${isUser ? 'ml-auto' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${isUser ? 'bg-primary/20' : 'bg-accent/20'}`}>
        {isUser ? <FiCode className="w-4 h-4 text-primary" /> : <VscCode className="w-4 h-4 text-accent" />}
      </div>
      <div className={`flex-1 p-4 rounded-xl border shadow-lg shadow-black/20 ${isUser ? 'bg-primary/10 border-primary/20' : 'bg-card border-border'}`}>
        <div className="text-sm leading-relaxed">{renderMarkdown(message.content ?? '')}</div>
        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <FiClock className="w-3 h-3" />
          {formatTimestamp(message.timestamp)}
        </div>
      </div>
    </div>
  )
}

function SpecsTab({ specParsing }: { specParsing?: SpecParsing }) {
  if (!specParsing) {
    return <div className="p-4 text-center text-muted-foreground text-sm">No spec data available</div>
  }

  const endpoints = Array.isArray(specParsing.endpoints) ? specParsing.endpoints : []

  return (
    <div className="space-y-4 p-1">
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <FiServer className="w-3 h-3" />
            API Name
          </div>
          <div className="text-sm font-medium text-foreground">{specParsing.api_name ?? 'Unknown'}</div>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <FiLock className="w-3 h-3" />
            Auth Type
          </div>
          <div className="text-sm font-medium text-foreground">{specParsing.auth_type ?? 'N/A'}</div>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-secondary/50 border border-border">
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
          <FiExternalLink className="w-3 h-3" />
          Base URL
        </div>
        <div className="text-sm font-mono text-primary break-all">{specParsing.base_url ?? 'N/A'}</div>
      </div>

      {specParsing.summary && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1">Summary</div>
          <div className="text-sm text-foreground/90 leading-relaxed">{renderMarkdown(specParsing.summary)}</div>
        </div>
      )}

      <Separator className="bg-border" />

      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Endpoints ({endpoints.length})</div>

      <div className="space-y-2">
        {endpoints.map((ep, idx) => (
          <EndpointCard key={idx} endpoint={ep} />
        ))}
        {endpoints.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-4">No endpoints found</div>
        )}
      </div>
    </div>
  )
}

function EndpointCard({ endpoint }: { endpoint: Endpoint }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <CollapsibleTrigger asChild>
        <button className="w-full p-3 rounded-lg bg-card border border-border hover:border-primary/30 transition-all duration-200 text-left shadow-md shadow-black/10 hover:shadow-lg hover:shadow-black/20">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className={`font-mono text-xs px-2 py-0.5 ${getMethodColor(endpoint.method)}`}>
              {(endpoint.method ?? 'GET').toUpperCase()}
            </Badge>
            <span className="font-mono text-sm text-foreground flex-1 truncate">{endpoint.path ?? '/'}</span>
            {expanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
          {endpoint.description && (
            <p className="text-xs text-muted-foreground mt-1.5 ml-[68px]">{endpoint.description}</p>
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-4 mt-2 space-y-2 pb-2">
          {endpoint.headers && (
            <div className="p-2.5 rounded-md bg-[hsl(231,18%,11%)] border border-border">
              <div className="text-xs text-muted-foreground mb-1">Headers</div>
              <code className="text-xs font-mono text-foreground/80 break-all">{endpoint.headers}</code>
            </div>
          )}
          {endpoint.parameters && endpoint.parameters !== 'N/A' && (
            <div className="p-2.5 rounded-md bg-[hsl(231,18%,11%)] border border-border">
              <div className="text-xs text-muted-foreground mb-1">Parameters</div>
              <code className="text-xs font-mono text-foreground/80">{endpoint.parameters}</code>
            </div>
          )}
          {endpoint.request_body && endpoint.request_body !== 'N/A' && (
            <div className="p-2.5 rounded-md bg-[hsl(231,18%,11%)] border border-border">
              <div className="text-xs text-muted-foreground mb-1">Request Body</div>
              <code className="text-xs font-mono text-foreground/80">{endpoint.request_body}</code>
            </div>
          )}
          {endpoint.response_schema && (
            <div className="p-2.5 rounded-md bg-[hsl(231,18%,11%)] border border-border">
              <div className="text-xs text-muted-foreground mb-1">Response Schema</div>
              <code className="text-xs font-mono text-foreground/80">{endpoint.response_schema}</code>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function TestResultsTab({ testing }: { testing?: Testing }) {
  if (!testing) {
    return <div className="p-4 text-center text-muted-foreground text-sm">No test data available</div>
  }

  const testResults = Array.isArray(testing.test_results) ? testing.test_results : []
  const total = parseInt(testing.total_tests ?? '0', 10) || testResults.length
  const passed = parseInt(testing.passed ?? '0', 10)
  const failed = parseInt(testing.failed ?? '0', 10)
  const warnings = parseInt(testing.warnings ?? '0', 10)

  return (
    <div className="space-y-4 p-1">
      <div className="grid grid-cols-4 gap-2">
        <div className="p-3 rounded-lg bg-secondary/50 border border-border text-center">
          <div className="text-lg font-bold text-foreground">{total}</div>
          <div className="text-xs text-muted-foreground">Total</div>
        </div>
        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-center">
          <div className="text-lg font-bold text-green-400">{passed}</div>
          <div className="text-xs text-green-400/70">Passed</div>
        </div>
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-center">
          <div className="text-lg font-bold text-red-400">{failed}</div>
          <div className="text-xs text-red-400/70">Failed</div>
        </div>
        <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
          <div className="text-lg font-bold text-yellow-400">{warnings}</div>
          <div className="text-xs text-yellow-400/70">Warnings</div>
        </div>
      </div>

      {testing.test_summary && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1">Summary</div>
          <div className="text-sm text-foreground/90 leading-relaxed">{renderMarkdown(testing.test_summary)}</div>
        </div>
      )}

      <Separator className="bg-border" />

      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Test Results</div>

      <div className="space-y-2">
        {testResults.map((tr, idx) => (
          <div key={idx} className="p-3 rounded-lg bg-card border border-border shadow-md shadow-black/10">
            <div className="flex items-center gap-2 mb-1.5">
              {getStatusIcon(tr.status)}
              <span className="text-sm font-medium text-foreground flex-1">{tr.test_name ?? 'Unnamed Test'}</span>
              <Badge variant="outline" className={`font-mono text-xs ${getMethodColor(tr.method)}`}>
                {(tr.method ?? '').toUpperCase()}
              </Badge>
            </div>
            <div className="ml-6 space-y-1">
              <div className="text-xs text-muted-foreground">
                <span className="font-mono">{tr.endpoint ?? ''}</span>
                {tr.expected_code && <span className="ml-2">Expected: {tr.expected_code}</span>}
              </div>
              {tr.details && <div className="text-xs text-foreground/70">{tr.details}</div>}
              {tr.failure_reason && (
                <div className="text-xs text-red-400 bg-red-500/10 rounded px-2 py-1 mt-1">{tr.failure_reason}</div>
              )}
            </div>
          </div>
        ))}
        {testResults.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-4">No test results</div>
        )}
      </div>

      {testing.recommendations && (
        <>
          <Separator className="bg-border" />
          <div className="p-3 rounded-lg bg-secondary/50 border border-border">
            <div className="text-xs text-muted-foreground mb-1.5 font-medium">Recommendations</div>
            <div className="text-sm">{renderMarkdown(testing.recommendations)}</div>
          </div>
        </>
      )}
    </div>
  )
}

function ErrorsTab({ errorAnalysis }: { errorAnalysis?: ErrorAnalysis }) {
  if (!errorAnalysis) {
    return <div className="p-4 text-center text-muted-foreground text-sm">No error analysis available</div>
  }

  const errors = Array.isArray(errorAnalysis.errors) ? errorAnalysis.errors : []
  const critical = parseInt(errorAnalysis.critical_count ?? '0', 10)
  const warningCount = parseInt(errorAnalysis.warning_count ?? '0', 10)
  const info = parseInt(errorAnalysis.info_count ?? '0', 10)

  return (
    <div className="space-y-4 p-1">
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-center">
          <div className="text-lg font-bold text-red-400">{critical}</div>
          <div className="text-xs text-red-400/70">Critical</div>
        </div>
        <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
          <div className="text-lg font-bold text-yellow-400">{warningCount}</div>
          <div className="text-xs text-yellow-400/70">Warning</div>
        </div>
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-center">
          <div className="text-lg font-bold text-blue-400">{info}</div>
          <div className="text-xs text-blue-400/70">Info</div>
        </div>
      </div>

      {errorAnalysis.overall_health && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1">Overall Health</div>
          <div className="text-sm text-foreground/90 leading-relaxed">{renderMarkdown(errorAnalysis.overall_health)}</div>
        </div>
      )}

      {errorAnalysis.error_summary && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1">Summary</div>
          <div className="text-sm text-foreground/90 leading-relaxed">{renderMarkdown(errorAnalysis.error_summary)}</div>
        </div>
      )}

      <Separator className="bg-border" />

      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Issues ({errors.length})</div>

      <div className="space-y-2">
        {errors.map((err, idx) => (
          <ErrorCard key={idx} error={err} />
        ))}
        {errors.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-4">No issues found</div>
        )}
      </div>
    </div>
  )
}

function ErrorCard({ error }: { error: ErrorItem }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <CollapsibleTrigger asChild>
        <button className="w-full p-3 rounded-lg bg-card border border-border hover:border-primary/30 transition-all duration-200 text-left shadow-md shadow-black/10 hover:shadow-lg hover:shadow-black/20">
          <div className="flex items-center gap-2">
            {getSeverityIcon(error.severity)}
            <span className="text-sm font-medium text-foreground flex-1">{error.title ?? 'Untitled Issue'}</span>
            <Badge variant="outline" className={`text-xs ${getSeverityColor(error.severity)}`}>
              {error.severity ?? 'unknown'}
            </Badge>
            {expanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
          </div>
          {error.category && (
            <div className="mt-1.5 ml-6 text-xs text-muted-foreground">{error.category}{error.related_endpoint ? ` | ${error.related_endpoint}` : ''}</div>
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-4 mt-2 space-y-2 pb-2">
          {error.description && (
            <div className="p-2.5 rounded-md bg-secondary/50 border border-border">
              <div className="text-xs text-muted-foreground mb-1">Description</div>
              <div className="text-xs text-foreground/80 leading-relaxed">{error.description}</div>
            </div>
          )}
          {error.root_cause && (
            <div className="p-2.5 rounded-md bg-secondary/50 border border-border">
              <div className="text-xs text-muted-foreground mb-1">Root Cause</div>
              <div className="text-xs text-foreground/80 leading-relaxed">{error.root_cause}</div>
            </div>
          )}
          {error.resolution_steps && (
            <div className="p-2.5 rounded-md bg-secondary/50 border border-border">
              <div className="text-xs text-muted-foreground mb-1">Resolution Steps</div>
              <div className="text-xs text-foreground/80">{renderMarkdown(error.resolution_steps)}</div>
            </div>
          )}
          {error.http_status && error.http_status !== 'N/A' && (
            <div className="flex items-center gap-2 ml-1">
              <span className="text-xs text-muted-foreground">HTTP Status:</span>
              <Badge variant="outline" className="text-xs font-mono">{error.http_status}</Badge>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function DocumentationTab({ documentation }: { documentation?: Documentation }) {
  if (!documentation) {
    return <div className="p-4 text-center text-muted-foreground text-sm">No documentation available</div>
  }

  const handleDownloadMarkdown = () => {
    const content = documentation.full_markdown ?? buildMarkdownFromParts(documentation)
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(documentation.title ?? 'api-docs').replace(/\s+/g, '-').toLowerCase()}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDownloadPDF = () => {
    const content = documentation.full_markdown ?? buildMarkdownFromParts(documentation)
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write('<!DOCTYPE html><html><head>')
      printWindow.document.write(`<title>${documentation.title ?? 'API Documentation'}</title>`)
      printWindow.document.write('<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6;color:#333}h1{border-bottom:2px solid #333;padding-bottom:8px}h2{border-bottom:1px solid #ccc;padding-bottom:4px;margin-top:24px}code{background:#f4f4f4;padding:2px 6px;border-radius:3px;font-size:0.9em}pre{background:#f4f4f4;padding:16px;border-radius:6px;overflow-x:auto}pre code{background:none;padding:0}</style>')
      printWindow.document.write('</head><body>')
      printWindow.document.write(`<h1>${documentation.title ?? 'API Documentation'}</h1>`)
      const escaped = content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
      printWindow.document.write(`<div style="white-space:pre-wrap;">${escaped}</div>`)
      printWindow.document.write('</body></html>')
      printWindow.document.close()
      setTimeout(() => { printWindow.print() }, 500)
    }
  }

  return (
    <div className="space-y-4 p-1">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={handleDownloadMarkdown} className="flex-1 text-xs border-border hover:bg-secondary">
          <FiDownload className="w-3 h-3 mr-1.5" />
          Download .md
        </Button>
        <Button size="sm" variant="outline" onClick={handleDownloadPDF} className="flex-1 text-xs border-border hover:bg-secondary">
          <FiDownload className="w-3 h-3 mr-1.5" />
          Print / PDF
        </Button>
      </div>

      {documentation.title && (
        <h3 className="font-bold text-base text-foreground">{documentation.title}</h3>
      )}

      {documentation.overview && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1 font-medium">Overview</div>
          <div className="text-sm">{renderMarkdown(documentation.overview)}</div>
        </div>
      )}

      {documentation.authentication_guide && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1 font-medium">Authentication</div>
          <div className="text-sm">{renderMarkdown(documentation.authentication_guide)}</div>
        </div>
      )}

      {documentation.endpoint_reference && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1 font-medium">Endpoint Reference</div>
          <div className="text-sm">{renderMarkdown(documentation.endpoint_reference)}</div>
        </div>
      )}

      {documentation.error_handling_guide && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1 font-medium">Error Handling</div>
          <div className="text-sm">{renderMarkdown(documentation.error_handling_guide)}</div>
        </div>
      )}

      {documentation.code_examples && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1 font-medium">Code Examples</div>
          <div className="text-sm">{renderMarkdown(documentation.code_examples)}</div>
        </div>
      )}

      {documentation.best_practices && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border">
          <div className="text-xs text-muted-foreground mb-1 font-medium">Best Practices</div>
          <div className="text-sm">{renderMarkdown(documentation.best_practices)}</div>
        </div>
      )}
    </div>
  )
}

function buildMarkdownFromParts(doc: Documentation): string {
  const parts: string[] = []
  if (doc.title) parts.push(`# ${doc.title}\n`)
  if (doc.overview) parts.push(`## Overview\n${doc.overview}\n`)
  if (doc.authentication_guide) parts.push(`${doc.authentication_guide}\n`)
  if (doc.endpoint_reference) parts.push(`${doc.endpoint_reference}\n`)
  if (doc.error_handling_guide) parts.push(`${doc.error_handling_guide}\n`)
  if (doc.code_examples) parts.push(`${doc.code_examples}\n`)
  if (doc.best_practices) parts.push(`${doc.best_practices}\n`)
  return parts.join('\n')
}

function AgentStatusSection({ activeAgentId, isProcessing }: { activeAgentId: string | null; isProcessing: boolean }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Workflow Coordinator', purpose: 'Orchestrates all sub-agents' },
    { id: 'spec-parser', name: 'Spec Parser', purpose: 'Parses API specifications' },
    { id: 'endpoint-tester', name: 'Endpoint Tester', purpose: 'Validates endpoint responses' },
    { id: 'error-analyzer', name: 'Error Analyzer', purpose: 'Analyzes errors and fixes' },
    { id: 'doc-generator', name: 'Doc Generator', purpose: 'Generates documentation' },
  ]

  return (
    <Card className="bg-card border-border shadow-lg shadow-black/20">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <FiDatabase className="w-3 h-3" />
          Agent Pipeline
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0">
        <div className="space-y-1.5">
          {agents.map((agent) => {
            const isActive = isProcessing && (activeAgentId === agent.id || activeAgentId === MANAGER_AGENT_ID)
            return (
              <div
                key={agent.id}
                className={`flex items-center gap-2 p-1.5 rounded-md text-xs transition-all duration-300 ${isActive ? 'bg-primary/10 border border-primary/20' : 'border border-transparent'}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground truncate">{agent.name}</div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// MAIN PAGE COMPONENT
// ============================================================
export default function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [currentWorkflowData, setCurrentWorkflowData] = useState<WorkflowResponse | null>(null)
  const [rightPanelOpen, setRightPanelOpen] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [currentSessionId, setCurrentSessionId] = useState('')
  const [showSampleData, setShowSampleData] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Initialize session ID on mount
  useEffect(() => {
    setCurrentSessionId(generateId())
  }, [])

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Save history to localStorage
  const saveHistory = useCallback((newHistory: HistoryEntry[]) => {
    setHistory(newHistory)
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory))
    } catch {
      // ignore storage errors
    }
  }, [])

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Toggle sample data
  useEffect(() => {
    if (showSampleData) {
      setMessages(SAMPLE_MESSAGES)
      setCurrentWorkflowData(SAMPLE_WORKFLOW_DATA)
      setRightPanelOpen(true)
    } else {
      setMessages([])
      setCurrentWorkflowData(null)
      setRightPanelOpen(false)
    }
  }, [showSampleData])

  const handleNewIntegration = () => {
    setMessages([])
    setCurrentWorkflowData(null)
    setRightPanelOpen(false)
    setInputValue('')
    setCurrentSessionId(generateId())
    setShowSampleData(false)
    setErrorMessage(null)
  }

  const handleLoadHistory = (entry: HistoryEntry) => {
    setShowSampleData(false)
    setMessages(Array.isArray(entry.messages) ? entry.messages : [])
    setCurrentWorkflowData(entry.workflowData ?? null)
    setRightPanelOpen(!!entry.workflowData)
    setCurrentSessionId(entry.id)
    setErrorMessage(null)
  }

  const handleDeleteHistory = (entryId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const newHistory = history.filter((h) => h.id !== entryId)
    saveHistory(newHistory)
  }

  const handleSendMessage = async () => {
    const trimmed = inputValue.trim()
    if (!trimmed || isProcessing) return

    setErrorMessage(null)

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    }

    const loadingMessage: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      isLoading: true,
    }

    setMessages((prev) => [...prev, userMessage, loadingMessage])
    setInputValue('')
    setIsProcessing(true)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(trimmed, MANAGER_AGENT_ID, { session_id: currentSessionId })

      if (result.success) {
        let data = result?.response?.result
        let parsed: WorkflowResponse | null = null

        if (typeof data === 'string') {
          parsed = parseLLMJson(data) as WorkflowResponse | null
        } else if (data && typeof data === 'object') {
          parsed = data as WorkflowResponse
        }

        // Try to unwrap from deeper nesting if needed
        if (parsed && !parsed.spec_parsing && !parsed.testing && !parsed.documentation && !parsed.error_analysis) {
          const maybeNested = (parsed as Record<string, unknown>)?.result ?? (parsed as Record<string, unknown>)?.data
          if (maybeNested && typeof maybeNested === 'object') {
            parsed = maybeNested as WorkflowResponse
          }
        }

        setCurrentWorkflowData(parsed)
        if (parsed) {
          setRightPanelOpen(true)
        }

        const specParsing = parsed?.spec_parsing
        const testing = parsed?.testing
        const errorAnalysis = parsed?.error_analysis
        const endpoints = Array.isArray(specParsing?.endpoints) ? specParsing.endpoints : []
        const summaryParts: string[] = []
        if (parsed?.workflow_status) {
          summaryParts.push(`**Workflow Status:** ${parsed.workflow_status}`)
        }
        if (specParsing?.api_name) {
          summaryParts.push(`\n### API: ${specParsing.api_name}`)
        }
        if (endpoints.length > 0) {
          summaryParts.push(`- **${endpoints.length} endpoints** parsed and catalogued`)
        }
        if (testing?.total_tests) {
          summaryParts.push(`- **${testing.total_tests} tests** executed: ${testing.passed ?? '0'} passed, ${testing.failed ?? '0'} failed, ${testing.warnings ?? '0'} warnings`)
        }
        if (errorAnalysis?.total_issues) {
          summaryParts.push(`- **${errorAnalysis.total_issues} issues** identified (${errorAnalysis.critical_count ?? '0'} critical, ${errorAnalysis.warning_count ?? '0'} warnings, ${errorAnalysis.info_count ?? '0'} info)`)
        }
        if (parsed?.documentation?.title) {
          summaryParts.push(`- **Documentation** generated and ready for download`)
        }
        summaryParts.push('\nCheck the results panel on the right for detailed breakdowns across all workflow stages.')

        const assistantContent = summaryParts.length > 1
          ? summaryParts.join('\n')
          : result?.response?.message ?? 'Integration workflow completed. Check the results panel for details.'

        const assistantMessage: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: assistantContent,
          timestamp: new Date().toISOString(),
          workflowData: parsed,
        }

        setMessages((prev) => {
          const withoutLoading = prev.filter((m) => !m.isLoading)
          return [...withoutLoading, assistantMessage]
        })

        // Save to history
        const apiName = specParsing?.api_name ?? trimmed.slice(0, 40)
        const hasFailures = (parseInt(testing?.failed ?? '0', 10) > 0) || (parseInt(errorAnalysis?.critical_count ?? '0', 10) > 0)
        const hasWarnings = (parseInt(testing?.warnings ?? '0', 10) > 0) || (parseInt(errorAnalysis?.warning_count ?? '0', 10) > 0)
        const status: 'success' | 'error' | 'warning' = hasFailures ? 'error' : hasWarnings ? 'warning' : 'success'

        const updatedMessages = [...messages.filter((m) => !m.isLoading), userMessage, assistantMessage]
        const existingIdx = history.findIndex((h) => h.id === currentSessionId)
        const newEntry: HistoryEntry = {
          id: currentSessionId,
          apiName,
          timestamp: new Date().toISOString(),
          status,
          messages: updatedMessages,
          workflowData: parsed,
        }

        let newHistory: HistoryEntry[]
        if (existingIdx >= 0) {
          newHistory = [...history]
          newHistory[existingIdx] = newEntry
        } else {
          newHistory = [newEntry, ...history]
        }
        saveHistory(newHistory.slice(0, 50))
      } else {
        const errMsg = result?.error ?? result?.response?.message ?? 'Unknown error occurred'
        setErrorMessage(errMsg)
        const errorAssistantMessage: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: `**Error:** ${errMsg}\n\nPlease try again or rephrase your request.`,
          timestamp: new Date().toISOString(),
        }
        setMessages((prev) => {
          const withoutLoading = prev.filter((m) => !m.isLoading)
          return [...withoutLoading, errorAssistantMessage]
        })
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Network error'
      setErrorMessage(errMsg)
      const errorAssistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `**Error:** ${errMsg}\n\nPlease check your connection and try again.`,
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => {
        const withoutLoading = prev.filter((m) => !m.isLoading)
        return [...withoutLoading, errorAssistantMessage]
      })
    } finally {
      setIsProcessing(false)
      setActiveAgentId(null)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <InlineErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground font-sans flex overflow-hidden" style={{ letterSpacing: '-0.01em', lineHeight: '1.5' }}>
        {/* LEFT SIDEBAR */}
        <div className="w-[280px] flex-shrink-0 border-r border-border bg-[hsl(231,18%,12%)] flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center shadow-lg shadow-primary/10">
                <VscCode className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-foreground tracking-tight">API Integration</h1>
                <p className="text-xs text-muted-foreground">Assistant</p>
              </div>
            </div>
            <Button
              onClick={handleNewIntegration}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-200 hover:shadow-xl hover:shadow-primary/30"
              size="sm"
            >
              <FiPlus className="w-4 h-4 mr-2" />
              New Integration
            </Button>
          </div>

          {/* Sample Data Toggle */}
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center justify-between">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>

          {/* History */}
          <div className="flex-1 overflow-hidden flex flex-col min-h-0">
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">History</div>
            </div>
            <ScrollArea className="flex-1 px-2">
              <div className="space-y-1 pb-4">
                {history.length === 0 && (
                  <div className="px-3 py-6 text-center">
                    <FiTerminal className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      No integrations yet -- describe your first API need to get started
                    </p>
                  </div>
                )}
                {history.map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => handleLoadHistory(entry)}
                    className={`w-full p-3 rounded-lg text-left transition-all duration-200 group hover:bg-secondary/50 border ${entry.id === currentSessionId ? 'border-primary/30 bg-primary/5' : 'border-transparent'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">{entry.apiName}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <FiClock className="w-3 h-3" />
                            {formatTimestamp(entry.timestamp)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {getStatusBadge(entry.status)}
                        <button
                          onClick={(e) => handleDeleteHistory(entry.id, e)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/20"
                        >
                          <FiTrash2 className="w-3 h-3 text-destructive" />
                        </button>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Agent Status */}
          <div className="p-3 border-t border-border flex-shrink-0">
            <AgentStatusSection activeAgentId={activeAgentId} isProcessing={isProcessing} />
          </div>
        </div>

        {/* CENTER CHAT AREA */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Chat Header */}
          <div className="h-14 border-b border-border px-6 flex items-center justify-between bg-card/50 backdrop-blur-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <FiActivity className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Integration Workflow</span>
              {isProcessing && (
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs animate-pulse">
                  Processing...
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {currentWorkflowData && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRightPanelOpen(!rightPanelOpen)}
                  className="text-xs border-border hover:bg-secondary"
                >
                  {rightPanelOpen ? <FiChevronRight className="w-4 h-4 mr-1" /> : <FiChevronLeft className="w-4 h-4 mr-1" />}
                  {rightPanelOpen ? 'Hide Results' : 'Show Results'}
                </Button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {messages.length === 0 && !isProcessing && (
              <div className="h-full flex items-center justify-center">
                <div className="text-center max-w-lg">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary/5">
                    <VscCode className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground mb-2">API Integration Assistant</h2>
                  <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                    Describe your API integration need or paste an API specification. The workflow will parse endpoints, run tests, analyze errors, and generate documentation automatically.
                  </p>
                  <div className="grid grid-cols-1 gap-2 text-left max-w-sm mx-auto">
                    {[
                      'Parse and catalog API endpoints',
                      'Run automated endpoint tests',
                      'Analyze errors and suggest fixes',
                      'Generate integration documentation',
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <FiCheck className="w-3 h-3 text-accent flex-shrink-0" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 max-w-4xl mx-auto">
              {messages.map((msg) => (
                <ChatBubble key={msg.id} message={msg} />
              ))}
              <div ref={chatEndRef} />
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mx-6 mb-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-center gap-2">
              <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
              <span className="text-xs text-destructive flex-1">{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} className="text-destructive hover:text-destructive/80">
                <FiX className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Input Area */}
          <div className="border-t border-border p-4 bg-card/30 backdrop-blur-sm flex-shrink-0">
            <div className="max-w-4xl mx-auto">
              <div className="flex gap-3 items-end">
                <div className="flex-1 relative">
                  <textarea
                    ref={textareaRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe your API integration need or paste your API spec..."
                    disabled={isProcessing}
                    className="w-full min-h-[48px] max-h-[200px] p-3 pr-4 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 resize-y font-mono disabled:opacity-50 shadow-lg shadow-black/10 transition-all duration-200"
                    rows={2}
                  />
                </div>
                <Button
                  onClick={handleSendMessage}
                  disabled={isProcessing || !inputValue.trim()}
                  className="h-12 px-6 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-200 hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <FiActivity className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <FiSend className="w-4 h-4 mr-2" />
                      Run Workflow
                    </>
                  )}
                </Button>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                <span>Press Enter to send, Shift+Enter for new line</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className={`flex-shrink-0 border-l border-border bg-[hsl(231,18%,12%)] transition-all duration-300 ease-in-out overflow-hidden ${rightPanelOpen ? 'w-[420px]' : 'w-0'}`}>
          {rightPanelOpen && currentWorkflowData && (
            <div className="w-[420px] h-full flex flex-col">
              {/* Panel Header */}
              <div className="h-14 border-b border-border px-4 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <FiActivity className="w-4 h-4 text-accent" />
                  <span className="text-sm font-medium text-foreground">Workflow Results</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRightPanelOpen(false)}
                  className="h-8 w-8 p-0 hover:bg-secondary"
                >
                  <FiX className="w-4 h-4" />
                </Button>
              </div>

              {/* Status Bar */}
              <div className="px-4 py-2.5 border-b border-border flex items-center gap-2 flex-shrink-0">
                <div className={`w-2 h-2 rounded-full ${(currentWorkflowData.workflow_status ?? '').toLowerCase() === 'completed' ? 'bg-accent' : 'bg-yellow-400'}`} />
                <span className="text-xs text-muted-foreground">
                  Status: <span className="text-foreground font-medium">{currentWorkflowData.workflow_status ?? 'Unknown'}</span>
                </span>
              </div>

              {/* Tabs */}
              <Tabs defaultValue="specs" className="flex-1 flex flex-col overflow-hidden">
                <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent px-2 pt-1 h-auto flex-shrink-0">
                  <TabsTrigger value="specs" className="text-xs data-[state=active]:bg-secondary data-[state=active]:text-foreground rounded-t-md rounded-b-none px-3 py-2 gap-1.5">
                    <FiTerminal className="w-3 h-3" />
                    Specs
                  </TabsTrigger>
                  <TabsTrigger value="tests" className="text-xs data-[state=active]:bg-secondary data-[state=active]:text-foreground rounded-t-md rounded-b-none px-3 py-2 gap-1.5">
                    <FiZap className="w-3 h-3" />
                    Tests
                  </TabsTrigger>
                  <TabsTrigger value="errors" className="text-xs data-[state=active]:bg-secondary data-[state=active]:text-foreground rounded-t-md rounded-b-none px-3 py-2 gap-1.5">
                    <FiAlertCircle className="w-3 h-3" />
                    Errors
                  </TabsTrigger>
                  <TabsTrigger value="docs" className="text-xs data-[state=active]:bg-secondary data-[state=active]:text-foreground rounded-t-md rounded-b-none px-3 py-2 gap-1.5">
                    <FiBook className="w-3 h-3" />
                    Docs
                  </TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-y-auto">
                  <TabsContent value="specs" className="m-0 p-3">
                    <SpecsTab specParsing={currentWorkflowData.spec_parsing} />
                  </TabsContent>

                  <TabsContent value="tests" className="m-0 p-3">
                    <TestResultsTab testing={currentWorkflowData.testing} />
                  </TabsContent>

                  <TabsContent value="errors" className="m-0 p-3">
                    <ErrorsTab errorAnalysis={currentWorkflowData.error_analysis} />
                  </TabsContent>

                  <TabsContent value="docs" className="m-0 p-3">
                    <DocumentationTab documentation={currentWorkflowData.documentation} />
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          )}
        </div>
      </div>
    </InlineErrorBoundary>
  )
}
