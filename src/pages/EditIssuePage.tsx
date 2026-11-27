import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FeedbackState } from '../components/FeedbackState'
import { IssueForm } from '../components/IssueForm'
import { useCivicIssue } from '../hooks/useCivicIssue'
import { updateIssue } from '../services/issueService'
import type { CreateCivicIssueInput } from '../types/issue'

export function EditIssuePage() {
  const { issueId } = useParams()
  const navigate = useNavigate()
  const { issue, loading, error, reload } = useCivicIssue(issueId)

  async function handleSubmit(input: CreateCivicIssueInput) {
    if (!issue) return
    const updated = await updateIssue(issue.id, input)
    navigate(`/issues/${encodeURIComponent(updated.id)}`)
  }

  if (loading) {
    return <div className="workspace-page"><FeedbackState title="Loading issue" message="Fetching the saved report." loading /></div>
  }
  if (error || !issue) {
    return (
      <div className="workspace-page">
        <FeedbackState actionLabel="Try again" message={error ?? 'Issue not found.'} onAction={reload} title="Could not open this report" />
        <Link className="back-link" to="/issues"><ArrowLeft size={15} aria-hidden="true" /> Back to issues</Link>
      </div>
    )
  }

  return (
    <div className="workspace-page workspace-page--narrow">
      <Link className="back-link" to={`/issues/${encodeURIComponent(issue.id)}`}><ArrowLeft size={15} aria-hidden="true" /> Back to report</Link>
      <header className="page-heading page-heading--form">
        <div>
          <span className="section-heading__eyebrow">EDIT REPORT</span>
          <h1>Update issue details</h1>
          <p>Changes to the report do not automatically change its official status or evidence assessment.</p>
        </div>
      </header>
      <div className="form-panel">
        <IssueForm key={issue.id} initialIssue={issue} onSubmit={handleSubmit} submitLabel="Save changes" />
      </div>
    </div>
  )
}
