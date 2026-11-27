import type { CivicIssue } from './issue'

export interface DashboardOverview {
  totalReportedIssues: number
  markedResolvedIssues: number
  issuesAwaitingAssessment: number
  potentialRecurringIssues: number
  recentlyReportedIssues: CivicIssue[]
}
