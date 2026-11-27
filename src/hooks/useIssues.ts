import { useCallback, useEffect, useState } from 'react'
import { getIssues } from '../services/issueService'
import type { CivicIssue, IssueFilters } from '../types/issue'

interface IssuesState {
  issues: CivicIssue[]
  loading: boolean
  error: string | null
  reload: () => void
}

export function useIssues(filters: IssueFilters = {}): IssuesState {
  const { category, status } = filters
  const [requestNumber, setRequestNumber] = useState(0)
  const [result, setResult] = useState<{
    key: string
    issues: CivicIssue[]
    error: string | null
  } | null>(null)
  const reload = useCallback(() => setRequestNumber((number) => number + 1), [])
  const requestKey = `${category ?? ''}:${status ?? ''}:${requestNumber}`

  useEffect(() => {
    let active = true
    void getIssues({ category, status }).then(
      (data) => {
        if (active) setResult({ key: requestKey, issues: data, error: null })
      },
      (reason: unknown) => {
        if (active) {
          setResult({
            key: requestKey,
            issues: [],
            error: reason instanceof Error ? reason.message : 'Please try again later.',
          })
        }
      },
    )

    return () => {
      active = false
    }
  }, [category, status, requestKey])

  const currentResult = result?.key === requestKey ? result : null
  return {
    issues: currentResult?.issues ?? [],
    loading: currentResult === null,
    error: currentResult?.error ?? null,
    reload,
  }
}
