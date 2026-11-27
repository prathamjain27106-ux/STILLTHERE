import { useState } from 'react'
import { ZoomIn, ZoomOut } from 'lucide-react'
import type { EvidenceAsset } from '../types/issue'
import { formatIssueDate } from '../utils/issuePresentation'

interface EvidenceComparisonProps {
  before: EvidenceAsset | null
  after: EvidenceAsset | null
}

export function EvidenceComparison({ before, after }: EvidenceComparisonProps) {
  const assetKey = `${before?.id ?? ''}:${after?.id ?? ''}`
  const [sliderState, setSliderState] = useState({ assetKey: '', value: 50 })
  const [zoomState, setZoomState] = useState({ assetKey: '', value: 1 })
  const [failedBeforeId, setFailedBeforeId] = useState<string | null>(null)
  const [failedAfterId, setFailedAfterId] = useState<string | null>(null)
  const position = sliderState.assetKey === assetKey ? sliderState.value : 50
  const zoom = zoomState.assetKey === assetKey ? zoomState.value : 1
  const beforeFailed = before !== null && before.id === failedBeforeId
  const afterFailed = after !== null && after.id === failedAfterId
  const canCompare = before !== null && after !== null && !beforeFailed && !afterFailed

  function changeZoom(amount: number) {
    setZoomState({
      assetKey,
      value: Math.min(2.5, Math.max(1, Math.round((zoom + amount) * 100) / 100)),
    })
  }

  return (
    <section className="evidence-comparison" aria-labelledby="evidence-comparison-title">
      <div className="evidence-comparison__heading">
        <div>
          <span className="section-heading__eyebrow">VISUAL CHECK</span>
          <h2 id="evidence-comparison-title">Before &amp; after comparison</h2>
        </div>
        {canCompare && (
          <div className="evidence-comparison__zoom" aria-label="Image zoom controls">
            <button aria-label="Zoom out" disabled={zoom <= 1} onClick={() => changeZoom(-0.25)} type="button">
              <ZoomOut size={16} aria-hidden="true" />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button aria-label="Zoom in" disabled={zoom >= 2.5} onClick={() => changeZoom(0.25)} type="button">
              <ZoomIn size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {!canCompare ? (
        <p className="evidence-comparison__empty">
          {beforeFailed || afterFailed
            ? 'Comparison is unavailable because an evidence image could not be loaded.'
            : 'Upload both before- and after-repair photos to enable the comparison.'}
        </p>
      ) : (
        <>
          <div className="evidence-comparison__canvas">
            <img
              alt="After repair evidence"
              className="evidence-comparison__image evidence-comparison__image--after"
              onError={() => setFailedAfterId(after.id)}
              src={after.url}
              style={{ transform: `scale(${zoom})` }}
            />
            <div
              className="evidence-comparison__before-clip"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                alt="Before repair evidence"
                className="evidence-comparison__image"
                onError={() => setFailedBeforeId(before.id)}
                src={before.url}
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <span className="evidence-comparison__label evidence-comparison__label--before">BEFORE</span>
            <span className="evidence-comparison__label evidence-comparison__label--after">AFTER</span>
            <span className="evidence-comparison__divider" style={{ left: `${position}%` }} aria-hidden="true">
              <span />
            </span>
            <input
              aria-label="Drag to compare before and after images"
              className="evidence-comparison__slider"
              max={100}
              min={0}
              onChange={(event) => setSliderState({ assetKey, value: Number(event.target.value) })}
              type="range"
              value={position}
            />
          </div>
          <div className="evidence-comparison__timestamps">
            <span>Before · {formatIssueDate(before.uploadedAt)}</span>
            <span>After · {formatIssueDate(after.uploadedAt)}</span>
          </div>
        </>
      )}
      <p className="evidence-comparison__disclaimer">
        Photos can show visible changes, but cannot establish the full quality or permanence of a repair.
      </p>
    </section>
  )
}
