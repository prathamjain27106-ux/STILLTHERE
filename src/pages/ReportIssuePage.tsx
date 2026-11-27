import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { IssueForm } from '../components/IssueForm'
import { createIssue } from '../services/issueService'
import type { CreateCivicIssueInput } from '../types/issue'

export function ReportIssuePage() {
  const navigate = useNavigate()

  async function handleSubmit(input: CreateCivicIssueInput) {
    const issue = await createIssue(input)
    navigate(`/issues/${encodeURIComponent(issue.id)}`)
  }

  return (
    <div className="workspace-page workspace-page--narrow">
      <Link className="back-link" to="/issues"><ArrowLeft size={15} aria-hidden="true" /> Back to issues</Link>
      <header className="page-heading page-heading--form">
        <div>
          <span className="section-heading__eyebrow">A BETTER RECORD STARTS HERE</span>
          <h1>Report an issue</h1>
          <p>Your report will be saved so you and your neighbors can follow its progress.</p>
        </div>
      </header>
      <div className="form-panel">
        <IssueForm onSubmit={handleSubmit} submitLabel="Submit report" />
      </div>
    </div>
  )
}
