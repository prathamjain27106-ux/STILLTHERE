import { useCallback, useEffect, useState } from 'react'
import { getDashboardOverview } from '../services/dashboardService'
import type { DashboardOverview } from '../types/dashboard'

interface DashboardOverviewState {
  overview: DashboardOverview | null
  error: string | null
  loading: boolean
  reload: () => void
}

export function useDashboardOverview(): DashboardOverviewState {
  const [requestNumber, setRequestNumber] = useState(0)
  const [result, setResult] = useState<{
    requestNumber: number
    overview: DashboardOverview | null
    error: string | null
  } | null>(null)
  const reload = useCallback(() => setRequestNumber((number) => number + 1), [])

  useEffect(() => {
    let active = true
    void getDashboardOverview().then(
      (data) => {
        if (active) setResult({ requestNumber, overview: data, error: null })
      },
      (reason: unknown) => {
        if (active) {
          setResult({
            requestNumber,
            overview: null,
            error: reason instanceof Error ? reason.message : 'Please try again later.',
          })
        }
      },
    )

    return () => {
      active = false
    }
  }, [requestNumber])

  const currentResult = result?.requestNumber === requestNumber ? result : null
  return {
    overview: currentResult?.overview ?? null,
    error: currentResult?.error ?? null,
    loading: currentResult === null,
    reload,
  }
}
