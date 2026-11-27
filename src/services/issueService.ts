import { ApiRequestError, apiRequest } from './apiClient'
import type {
  CivicIssue,
  CreateCivicIssueInput,
  EvidenceAsset,
  EvidenceSide,
  IssueFilters,
  UpdateCivicIssueInput,
} from '../types/issue'
import type { DashboardOverview } from '../types/dashboard'

interface IssueListResponse {
  items: CivicIssue[]
  count: number
}

export const MAX_EVIDENCE_FILE_SIZE = 8 * 1024 * 1024

export interface EvidenceUploadResult {
  issue: CivicIssue
  evidence: EvidenceAsset
}

interface EvidenceUploadEnvelope {
  success: boolean
  data?: EvidenceUploadResult
  error?: {
    code?: string
    message?: string
  }
}

export async function getIssues(filters: IssueFilters = {}): Promise<CivicIssue[]> {
  const search = new URLSearchParams()
  if (filters.category) search.set('category', filters.category)
  if (filters.status) search.set('status', filters.status)
  const query = search.size ? `?${search.toString()}` : ''
  const result = await apiRequest<IssueListResponse>(`/api/issues${query}`)
  return result.items
}

export function getIssue(id: string): Promise<CivicIssue> {
  return apiRequest<CivicIssue>(`/api/issues/${encodeURIComponent(id)}`)
}

export function createIssue(input: CreateCivicIssueInput): Promise<CivicIssue> {
  return apiRequest<CivicIssue>('/api/issues', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateIssue(id: string, input: UpdateCivicIssueInput): Promise<CivicIssue> {
  return apiRequest<CivicIssue>(`/api/issues/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function uploadIssueEvidence(
  issueId: string,
  side: EvidenceSide,
  file: File,
  onProgress: (percentage: number) => void,
): Promise<EvidenceUploadResult> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `/api/issues/${encodeURIComponent(issueId)}/evidence?side=${side}`)
    request.setRequestHeader('Accept', 'application/json')
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
    })
    request.addEventListener('error', () => reject(new Error('The image could not be uploaded. Check your connection and try again.')))
    request.addEventListener('timeout', () => reject(new Error('The image upload timed out. Please try again.')))
    request.timeout = 120_000
    request.addEventListener('load', () => {
      let payload: EvidenceUploadEnvelope
      try {
        payload = JSON.parse(request.responseText) as EvidenceUploadEnvelope
      } catch {
        reject(new Error(`The server returned an invalid response (${request.status}).`))
        return
      }

      if (request.status < 200 || request.status >= 300 || !payload.success || !payload.data) {
        reject(new ApiRequestError(
          request.status,
          payload.error?.code ?? 'REQUEST_FAILED',
          payload.error?.message ?? 'The image could not be uploaded.',
        ))
        return
      }
      resolve(payload.data)
    })

    const body = new FormData()
    body.append('image', file, file.name)
    request.send(body)
  })
}

export function getDashboardOverview(): Promise<DashboardOverview> {
  return apiRequest<DashboardOverview>('/api/dashboard/overview')
}
