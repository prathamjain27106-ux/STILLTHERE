import { useState } from 'react'
import { ArrowLeft, MapPin, Pencil, ShieldCheck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { EvidenceComparison } from '../components/EvidenceComparison'
import { EvidenceTimeline } from '../components/EvidenceTimeline'
import { EvidenceUploadPanel } from '../components/EvidenceUploadPanel'
import { FeedbackState } from '../components/FeedbackState'
import { useCivicIssue } from '../hooks/useCivicIssue'
import { EVIDENCE_ASSESSMENTS, OFFICIAL_STATUSES } from '../types/issue'
import type { EvidenceAssessment, OfficialIssueStatus } from '../types/issue'
import { formatEvidenceAssessment, formatIssueDate, formatOfficialStatus, officialStatusTone } from '../utils/issuePresentation'
import { updateIssue } from '../services/issueService'

export function IssueDetailPage() {
  const { issueId } = useParams()
  const { issue, loading, error, reload, replaceIssue } = useCivicIssue(issueId)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)

  async function updateStatus(field: 'officialStatus' | 'evidenceAssessment', value: OfficialIssueStatus | EvidenceAssessment) {
    if (!issue) return
    setSaving(true)
    setSaveError(null)
    setSaveNotice(null)
    try {
      await updateIssue(issue.id, { [field]: value })
      setSaveNotice(field === 'officialStatus'
        ? 'Official status saved. Evidence assessment was not changed.'
        : 'Evidence assessment saved independently of official status.')
      reload()
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : 'The change could not be saved.')
    } finally {
      setSaving(false)
    }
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

  const tone = officialStatusTone(issue.officialStatus)

  return (
    <div className="workspace-page workspace-page--narrow">
      <Link className="back-link" to="/issues"><ArrowLeft size={15} aria-hidden="true" /> All issues</Link>
      <article className="detail-panel">
        <header className="detail-header">
          <div>
            <div className="issue-card__meta">
              <span>{issue.category}</span>
              <span className={`status-pill status-pill--${tone}`}>{formatOfficialStatus(issue.officialStatus)}</span>
              {issue.isDemoData && <span className="demo-pill">DEMO DATA</span>}
            </div>
            <h1>{issue.title}</h1>
            <p className="detail-header__location"><MapPin size={15} aria-hidden="true" />{issue.location}</p>
          </div>
          <Link className="button button--quiet" to={`/issues/${encodeURIComponent(issue.id)}/edit`}><Pencil size={15} /> Edit details</Link>
        </header>

        {issue.isDemoData && <p className="demo-notice">This is fictional demonstration data. It was added to help preview the issue workflow.</p>}
        <div className="detail-dates">
          <span>Reported {formatIssueDate(issue.reportedAt)}</span>
          <span>Updated {formatIssueDate(issue.updatedAt)}</span>
        </div>
        <section className="detail-section">
          <h2>What was reported</h2>
          <p className="detail-description">{issue.description}</p>
        </section>

        <div className="detail-controls">
          <section className="detail-control">
            <div className="detail-control__heading">
              <span className="detail-control__icon"><ShieldCheck size={17} aria-hidden="true" /></span>
              <div><h2>Official status</h2><p>Recorded city or agency progress.</p></div>
            </div>
            <label>
              <span className="sr-only">Official status</span>
              <select
                disabled={saving}
                onChange={(event) => void updateStatus('officialStatus', event.target.value as OfficialIssueStatus)}
                value={issue.officialStatus}
              >
                {OFFICIAL_STATUSES.map((status) => <option key={status} value={status}>{formatOfficialStatus(status)}</option>)}
              </select>
            </label>
          </section>
          <section className="detail-control">
            <div className="detail-control__heading">
              <span className="detail-control__icon detail-control__icon--amber"><ShieldCheck size={17} aria-hidden="true" /></span>
              <div><h2>Evidence assessment</h2><p>Separate from the official status; not automated.</p></div>
            </div>
            <label>
              <span className="sr-only">Evidence assessment</span>
              <select
                disabled={saving}
                onChange={(event) => void updateStatus('evidenceAssessment', event.target.value as EvidenceAssessment)}
                value={issue.evidenceAssessment}
              >
                {EVIDENCE_ASSESSMENTS.map((assessment) => <option key={assessment} value={assessment}>{formatEvidenceAssessment(assessment)}</option>)}
              </select>
            </label>
          </section>
        </div>
        {saving && <p className="save-notice" role="status">Saving update...</p>}
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
        {saveNotice && <p className="save-notice" role="status">{saveNotice}</p>}

        <section className="evidence-management" aria-labelledby="evidence-management-title">
          <div className="evidence-management__heading">
            <div>
              <span className="section-heading__eyebrow">FIELD EVIDENCE</span>
              <h2 id="evidence-management-title">Before &amp; after</h2>
            </div>
            <p>Photographs provide a visual record of reported conditions and follow-up.</p>
          </div>
          <div className="evidence-grid" aria-label="Issue evidence">
            <EvidenceUploadPanel issue={issue} onUploaded={replaceIssue} side="before" />
            <EvidenceUploadPanel issue={issue} onUploaded={replaceIssue} side="after" />
          </div>
          <EvidenceComparison
            after={issue.afterEvidence[0] ?? null}
            before={issue.beforeEvidence[0] ?? null}
          />
          <p className="evidence-honesty-note">
            Uploads do not run an analysis; new evidence remains not assessed until a genuine assessment is made.
          </p>
        </section>
        <EvidenceTimeline events={issue.timeline} />
      </article>
    </div>
  )
}
