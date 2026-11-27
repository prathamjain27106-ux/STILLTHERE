import { useCallback, useEffect, useState } from 'react'
import { getIssue } from '../services/issueService'
import type { CivicIssue } from '../types/issue'

interface CivicIssueState {
  issue: CivicIssue | null
  loading: boolean
  error: string | null
  reload: () => void
  replaceIssue: (issue: CivicIssue) => void
}

export function useCivicIssue(id: string | undefined): CivicIssueState {
  const [requestNumber, setRequestNumber] = useState(0)
  const [result, setResult] = useState<{
    key: string
    issue: CivicIssue | null
    error: string | null
  } | null>(null)
  const reload = useCallback(() => setRequestNumber((number) => number + 1), [])
  const requestKey = `${id ?? ''}:${requestNumber}`
  const replaceIssue = useCallback((issue: CivicIssue) => {
    setResult({ key: requestKey, issue, error: null })
  }, [requestKey])

  useEffect(() => {
    let active = true
    if (!id) return

    void getIssue(id).then(
      (data) => {
        if (active) setResult({ key: requestKey, issue: data, error: null })
      },
      (reason: unknown) => {
        if (active) {
          setResult({
            key: requestKey,
            issue: null,
            error: reason instanceof Error ? reason.message : 'Please try again later.',
          })
        }
      },
    )

    return () => {
      active = false
    }
  }, [id, requestKey])

  const currentResult = result?.key === requestKey ? result : null
  return {
    issue: currentResult?.issue ?? null,
    loading: Boolean(id) && currentResult === null,
    error: id ? currentResult?.error ?? null : 'Issue not found.',
    reload,
    replaceIssue,
  }
}
