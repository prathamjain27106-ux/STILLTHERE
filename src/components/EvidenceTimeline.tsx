import { FileText, Image, Pencil, RefreshCw, ShieldCheck } from 'lucide-react'
import type { IssueTimelineEvent } from '../types/issue'
import { formatEvidenceAssessment, formatIssueDate, formatOfficialStatus } from '../utils/issuePresentation'

interface EvidenceTimelineProps {
  events: IssueTimelineEvent[]
}

function eventTitle(event: IssueTimelineEvent): string {
  switch (event.type) {
    case 'ISSUE_REPORTED':
      return 'Issue reported'
    case 'ISSUE_DETAILS_UPDATED':
      return 'Issue details updated'
    case 'OFFICIAL_STATUS_CHANGED':
      return `Official status changed: ${formatOfficialStatus(event.fromOfficialStatus)} → ${formatOfficialStatus(event.toOfficialStatus)}`
    case 'EVIDENCE_ASSESSMENT_UPDATED':
      return `Evidence assessment changed: ${formatEvidenceAssessment(event.fromEvidenceAssessment)} → ${formatEvidenceAssessment(event.toEvidenceAssessment)}`
    case 'BEFORE_EVIDENCE_UPLOADED':
      return 'Before-repair photo uploaded'
    case 'BEFORE_EVIDENCE_REPLACED':
      return 'Before-repair photo replaced'
    case 'AFTER_EVIDENCE_UPLOADED':
      return 'After-repair photo uploaded'
    case 'AFTER_EVIDENCE_REPLACED':
      return 'After-repair photo replaced'
  }
}

function eventIcon(event: IssueTimelineEvent) {
  if (event.type.startsWith('BEFORE_') || event.type.startsWith('AFTER_')) return <Image size={15} aria-hidden="true" />
  if (event.type === 'OFFICIAL_STATUS_CHANGED') return <RefreshCw size={15} aria-hidden="true" />
  if (event.type === 'EVIDENCE_ASSESSMENT_UPDATED') return <ShieldCheck size={15} aria-hidden="true" />
  if (event.type === 'ISSUE_DETAILS_UPDATED') return <Pencil size={15} aria-hidden="true" />
  return <FileText size={15} aria-hidden="true" />
}

export function EvidenceTimeline({ events }: EvidenceTimelineProps) {
  const orderedEvents = [...events].sort((left, right) => left.occurredAt.localeCompare(right.occurredAt))

  return (
    <section className="evidence-timeline" aria-labelledby="evidence-timeline-title">
      <span className="section-heading__eyebrow">SAVED HISTORY</span>
      <h2 id="evidence-timeline-title">Issue timeline</h2>
      <ol>
        {orderedEvents.map((event) => (
          <li className="evidence-timeline__event" key={event.id}>
            <span className="evidence-timeline__icon">{eventIcon(event)}</span>
            <div className="evidence-timeline__content">
              <strong>{eventTitle(event)}</strong>
              {'originalName' in event && <span className="evidence-timeline__detail">{event.originalName}</span>}
              {'changedFields' in event && event.changedFields.length ? (
                <span className="evidence-timeline__detail">
                  Changed: {event.changedFields.map((field) => field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)).join(', ')}
                </span>
              ) : null}
              <time dateTime={event.occurredAt}>{formatIssueDate(event.occurredAt)}</time>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
