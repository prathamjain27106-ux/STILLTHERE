import { ArrowRight, CheckCheck, CircleDashed, FileText, Repeat2, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FeedbackState } from '../components/FeedbackState'
import { IssueCard } from '../components/IssueCard'
import { MetricCard } from '../components/MetricCard'
import { useDashboardOverview } from '../hooks/useDashboardOverview'

export function DashboardPage() {
  const { overview, error, loading, reload } = useDashboardOverview()
  const metrics = overview ? [
    { id: 'total', label: 'Total reported issues', value: overview.totalReportedIssues, detail: 'Saved neighborhood reports', tone: 'green' as const, icon: FileText },
    { id: 'resolved', label: 'Marked resolved', value: overview.markedResolvedIssues, detail: 'Official status only', tone: 'amber' as const, icon: CheckCheck },
    { id: 'assessment', label: 'Awaiting assessment', value: overview.issuesAwaitingAssessment, detail: 'Evidence not yet assessed', tone: 'coral' as const, icon: CircleDashed },
    { id: 'recurring', label: 'Potential recurring', value: overview.potentialRecurringIssues, detail: 'Repeated category and location', tone: 'green' as const, icon: Repeat2 },
  ] : []

  return (
    <div className="dashboard-page" id="overview">
      <section className="welcome-section" aria-labelledby="welcome-heading">
        <div className="welcome-section__copy">
          <div className="eyebrow"><span className="eyebrow__line" /> YOUR NEIGHBORHOOD, IN THE LOOP</div>
          <h1 id="welcome-heading">Your voice is<br /><span>still being heard.</span></h1>
          <p>A complaint isn't solved just because it says closed.</p>
        </div>
        <Link className="text-link" to="/issues">
          See what needs attention <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
        </Link>
        <div className="welcome-section__seal" aria-hidden="true">
          <span className="seal__orbit seal__orbit--outer" />
          <span className="seal__orbit seal__orbit--inner" />
          <span className="seal__center"><Sparkles size={25} strokeWidth={1.4} /></span>
          <span className="seal__point seal__point--one" />
          <span className="seal__point seal__point--two" />
          <span className="seal__point seal__point--three" />
        </div>
      </section>

      <section className="metrics-section" aria-label="Neighborhood overview">
        <div className="section-heading">
          <div>
            <span className="section-heading__eyebrow">AT A GLANCE</span>
            <h2>A little more accountability.</h2>
          </div>
          <span className="data-note"><span className="data-note__dot" /> Fictional seed records are labelled</span>
        </div>
        {error && <FeedbackState actionLabel="Try again" message={error} onAction={reload} title="Could not load dashboard" />}
        {loading && <FeedbackState title="Loading dashboard" message="Gathering the latest saved issue data." loading />}
        {overview && (
          <>
            <div className="metrics-grid">
              {metrics.map((metric) => (
                <MetricCard key={metric.id} label={metric.label} value={String(metric.value)} detail={metric.detail} icon={metric.icon} tone={metric.tone} />
              ))}
            </div>
            <p className="recurrence-note">Potential recurring issues count duplicate reports with the same category and normalized location.</p>
          </>
        )}
      </section>

      <section className="updates-section" id="complaints" aria-labelledby="updates-heading">
        <div className="updates-section__main">
          <div className="section-heading section-heading--row">
            <div>
              <span className="section-heading__eyebrow">THE PAPER TRAIL</span>
              <h2 id="updates-heading">Recently reported</h2>
            </div>
            <Link className="text-link text-link--small" to="/issues">
              All issues <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>
          <div className="issue-list issue-list--compact">
            {overview?.recentlyReportedIssues.map((issue) => <IssueCard issue={issue} key={issue.id} />)}
            {overview && overview.recentlyReportedIssues.length === 0 && (
              <p className="empty-list-note">No reports yet. <Link to="/issues/new">Submit the first report.</Link></p>
            )}
          </div>
        </div>

        <aside className="follow-up-card" id="local-pulse">
          <div className="follow-up-card__topline">
            <span className="follow-up-card__icon"><CheckCheck size={17} strokeWidth={1.7} /></span>
            <span className="follow-up-card__label">A NOTE ON FOLLOW-THROUGH</span>
          </div>
          <p className="follow-up-card__quote">&quot;Closed&quot; is a status.<br /><em>Resolved</em> is a real-world result.</p>
          <p className="follow-up-card__body">Official progress and evidence assessments remain separate, so every issue keeps an honest record.</p>
          <Link to="/issues" className="follow-up-card__link">Explore community issues <ArrowRight size={15} strokeWidth={1.8} /></Link>
          <span className="follow-up-card__decoration" aria-hidden="true">S</span>
        </aside>
      </section>

      <section className="local-pulse" id="updates" aria-label="Local pulse">
        <span className="local-pulse__mark"><span /></span>
        <p><strong>Small updates matter.</strong> Follow a report, add context, and help your neighborhood stay in the loop.</p>
        <Link to="/issues" aria-label="Browse all issues"><ArrowRight size={17} strokeWidth={1.8} /></Link>
      </section>
    </div>
  )
}
