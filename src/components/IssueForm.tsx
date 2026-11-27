import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ISSUE_CATEGORIES } from '../types/issue'
import type { CivicIssue, CreateCivicIssueInput } from '../types/issue'

interface IssueFormProps {
  initialIssue?: CivicIssue
  submitLabel: string
  onSubmit: (input: CreateCivicIssueInput) => Promise<void>
}

function getInitialValues(issue?: CivicIssue): CreateCivicIssueInput {
  return {
    title: issue?.title ?? '',
    description: issue?.description ?? '',
    category: issue?.category ?? ISSUE_CATEGORIES[0],
    location: issue?.location ?? '',
  }
}

export function IssueForm({ initialIssue, submitLabel, onSubmit }: IssueFormProps) {
  const [values, setValues] = useState(() => getInitialValues(initialIssue))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function updateField<K extends keyof CreateCivicIssueInput>(field: K, value: CreateCivicIssueInput[K]) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = {
      ...values,
      title: values.title.trim(),
      description: values.description.trim(),
      location: values.location.trim(),
    }

    if (input.title.length < 5 || input.description.length < 10 || input.location.length < 3) {
      setError('Add a title, description, and location with enough detail to submit.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(input)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The issue could not be saved. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="issue-form" onSubmit={handleSubmit} noValidate>
      <div className="form-intro">
        <span className="section-heading__eyebrow">{initialIssue ? 'UPDATE REPORT DETAILS' : 'HELP YOUR NEIGHBORHOOD'}</span>
        <p>Share clear details so the right people can understand and follow up on the issue.</p>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}

      <label className="form-field">
        <span>Issue title <span aria-hidden="true">*</span></span>
        <input
          autoComplete="off"
          maxLength={120}
          minLength={5}
          onChange={(event) => updateField('title', event.target.value)}
          placeholder="For example, pothole near the library"
          required
          value={values.title}
        />
      </label>

      <label className="form-field">
        <span>Category <span aria-hidden="true">*</span></span>
        <select
          onChange={(event) => updateField('category', event.target.value as CreateCivicIssueInput['category'])}
          required
          value={values.category}
        >
          {ISSUE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>

      <label className="form-field">
        <span>Location <span aria-hidden="true">*</span></span>
        <input
          autoComplete="street-address"
          maxLength={200}
          minLength={3}
          onChange={(event) => updateField('location', event.target.value)}
          placeholder="Street address, intersection, or nearby landmark"
          required
          value={values.location}
        />
      </label>

      <label className="form-field">
        <span>Description <span aria-hidden="true">*</span></span>
        <textarea
          maxLength={2000}
          minLength={10}
          onChange={(event) => updateField('description', event.target.value)}
          placeholder="What is happening? Include details that will help someone find and understand the issue."
          required
          rows={5}
          value={values.description}
        />
        <span className="form-field__hint">{values.description.length}/2000 characters</span>
      </label>

      {!initialIssue && (
        <p className="form-note">New reports start as <strong>Reported</strong>. Official progress and evidence assessments are tracked separately.</p>
      )}

      <div className="form-actions">
        <Link className="button button--quiet" to={initialIssue ? `/issues/${encodeURIComponent(initialIssue.id)}` : '/issues'}>Cancel</Link>
        <button className="button button--primary" disabled={submitting} type="submit">
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
