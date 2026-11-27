import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatIssueDate, formatOfficialStatus, officialStatusTone } from '../utils/issuePresentation'
import type { CivicIssue } from '../types/issue'

interface IssueCardProps {
  issue: CivicIssue
}

export function IssueCard({ issue }: IssueCardProps) {
  const tone = officialStatusTone(issue.officialStatus)

  return (
    <article className="issue-card">
      <div className={`issue-card__marker issue-card__marker--${tone}`} aria-hidden="true">
        {issue.category.slice(0, 1)}
      </div>
      <div className="issue-card__content">
        <div className="issue-card__meta">
          <span>{issue.category}</span>
          <span className={`status-pill status-pill--${tone}`}>{formatOfficialStatus(issue.officialStatus)}</span>
          {issue.isDemoData && <span className="demo-pill">DEMO DATA</span>}
        </div>
        <h3>{issue.title}</h3>
        <p>{issue.description}</p>
        <div className="issue-card__footer">
          <span><MapPin size={13} aria-hidden="true" />{issue.location}</span>
          <span>Updated {formatIssueDate(issue.updatedAt)}</span>
        </div>
      </div>
      <Link className="issue-card__link" to={`/issues/${encodeURIComponent(issue.id)}`} aria-label={`Open ${issue.title}`}>
        <ArrowUpRight size={17} strokeWidth={1.8} aria-hidden="true" />
      </Link>
    </article>
  )
}
