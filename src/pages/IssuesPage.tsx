import { useMemo, useState } from 'react'
import { ArrowRight, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FeedbackState } from '../components/FeedbackState'
import { IssueCard } from '../components/IssueCard'
import { useIssues } from '../hooks/useIssues'
import { ISSUE_CATEGORIES, OFFICIAL_STATUSES } from '../types/issue'
import type { IssueCategory, OfficialIssueStatus } from '../types/issue'

export function IssuesPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<IssueCategory | undefined>()
  const [status, setStatus] = useState<OfficialIssueStatus | undefined>()
  const { issues, loading, error, reload } = useIssues({ category, status })
  const filteredIssues = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase()
    if (!searchTerm) return issues
    return issues.filter((issue) => [
      issue.title,
      issue.description,
      issue.category,
      issue.location,
      issue.id,
    ].some((value) => value.toLocaleLowerCase().includes(searchTerm)))
  }, [issues, query])
  const hasFilters = Boolean(query || category || status)

  function clearFilters() {
    setQuery('')
    setCategory(undefined)
    setStatus(undefined)
  }

  return (
    <div className="workspace-page">
      <header className="page-heading">
        <div>
          <span className="section-heading__eyebrow">ISSUE MANAGEMENT</span>
          <h1>Neighborhood issues</h1>
          <p>Track reports from first notice through verified follow-through.</p>
        </div>
        <Link className="button button--primary" to="/issues/new">
          <Plus size={16} aria-hidden="true" /> Report an issue
        </Link>
      </header>

      <section className="issues-panel" aria-label="Issue reports">
        <div className="issues-toolbar">
          <label className="search-field">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Search issues</span>
            <input onChange={(event) => setQuery(event.target.value)} placeholder="Search reports, places, or details" value={query} />
          </label>
          <label className="filter-field">
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span className="sr-only">Filter by category</span>
            <select
              onChange={(event) => setCategory(ISSUE_CATEGORIES.find((item) => item === event.target.value))}
              value={category ?? ''}
            >
              <option value="">All categories</option>
              {ISSUE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="filter-field filter-field--status">
            <span className="sr-only">Filter by official status</span>
            <select
              onChange={(event) => setStatus(OFFICIAL_STATUSES.find((item) => item === event.target.value))}
              value={status ?? ''}
            >
              <option value="">All official statuses</option>
              {OFFICIAL_STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
            </select>
          </label>
        </div>

        <div className="issues-panel__summary">
          <span>{loading ? 'Loading reports...' : `${filteredIssues.length} ${filteredIssues.length === 1 ? 'report' : 'reports'}`}</span>
          {hasFilters && <button className="clear-filters" onClick={clearFilters} type="button">Clear filters</button>}
        </div>

        {loading && <FeedbackState title="Loading reports" message="Fetching the latest saved neighborhood issues." loading />}
        {!loading && error && <FeedbackState actionLabel="Try again" message={error} onAction={reload} title="Could not load reports" />}
        {!loading && !error && filteredIssues.length === 0 && (
          <div className="empty-state">
            <div className="empty-state__mark"><Search size={19} aria-hidden="true" /></div>
            <h2>{hasFilters ? 'No matching reports' : 'No reports yet'}</h2>
            <p>{hasFilters ? 'Try another search or clear the selected filters.' : 'Be the first to report an issue in your neighborhood.'}</p>
            {hasFilters ? (
              <button className="text-link" onClick={clearFilters} type="button">Clear filters <ArrowRight size={15} /></button>
            ) : (
              <Link className="text-link" to="/issues/new">Report an issue <ArrowRight size={15} /></Link>
            )}
          </div>
        )}
        {!loading && !error && filteredIssues.length > 0 && (
          <div className="issue-list">
            {filteredIssues.map((issue) => <IssueCard issue={issue} key={issue.id} />)}
          </div>
        )}
      </section>
    </div>
  )
}
