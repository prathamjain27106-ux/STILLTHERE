import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { CalendarDays, Camera, ImageOff, Upload } from 'lucide-react'
import type { CivicIssue, EvidenceAsset, EvidenceSide } from '../types/issue'
import { formatIssueDate } from '../utils/issuePresentation'
import { MAX_EVIDENCE_FILE_SIZE, uploadIssueEvidence } from '../services/issueService'

interface EvidenceUploadPanelProps {
  issue: CivicIssue
  side: EvidenceSide
  onUploaded: (issue: CivicIssue) => void
}

export function EvidenceUploadPanel({ issue, side, onUploaded }: EvidenceUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploadedAsset, setUploadedAsset] = useState<EvidenceAsset | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)
  const [failedPreviewId, setFailedPreviewId] = useState<string | null>(null)
  const savedAsset = issue[`${side}Evidence`][0] ?? null
  const asset = uploadedAsset ?? savedAsset
  const label = side === 'before' ? 'Before repair' : 'After repair'
  const previewFailed = asset?.id === failedPreviewId

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    setUploadError(null)
    setUploadNotice(null)
    if (file.size > MAX_EVIDENCE_FILE_SIZE) {
      setUploadProgress(null)
      setUploadError('Each image must be 8 MB or smaller.')
      input.value = ''
      return
    }

    setUploadProgress(0)
    try {
      const result = await uploadIssueEvidence(issue.id, side, file, setUploadProgress)
      setUploadedAsset(result.evidence)
      setUploadNotice(`${label} image saved.`)
      onUploaded(result.issue)
    } catch (reason) {
      setUploadError(reason instanceof Error ? reason.message : 'The image could not be uploaded.')
    } finally {
      setUploadProgress(null)
      input.value = ''
    }
  }

  return (
    <section className="evidence-card evidence-upload-card" aria-label={`${label} evidence`}>
      <div className="evidence-upload-card__heading">
        <span className="section-heading__eyebrow">{side === 'before' ? 'BEFORE REPAIR' : 'AFTER REPAIR'}</span>
        <span className="evidence-upload-card__icon"><Camera size={17} aria-hidden="true" /></span>
      </div>
      <h2>{side === 'before' ? 'Original issue photo' : 'Follow-up photo'}</h2>
      <div className="evidence-preview">
        {asset && !previewFailed
          ? <img src={asset.url} alt={`${label} evidence`} onError={() => setFailedPreviewId(asset.id)} />
          : (
            <div className="evidence-preview__empty">
              <ImageOff size={22} aria-hidden="true" />
              <span>{asset ? 'This image is unavailable.' : `No ${side} photo uploaded yet.`}</span>
            </div>
          )}
      </div>
      {asset && (
        <div className="evidence-upload-card__metadata">
          <span><CalendarDays size={13} aria-hidden="true" /> Uploaded {formatIssueDate(asset.uploadedAt)}</span>
          <span className="evidence-upload-card__filename">{asset.originalName} · {(asset.sizeBytes / 1024).toFixed(1)} KB</span>
        </div>
      )}
      <input
        ref={inputRef}
        accept="image/jpeg,image/png,image/webp"
        className="evidence-file-input"
        onChange={(event) => void handleFileChange(event)}
        type="file"
      />
      <button
        className="button button--quiet evidence-upload-card__button"
        disabled={uploadProgress !== null}
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        <Upload size={15} aria-hidden="true" />
        {asset ? 'Replace image' : 'Upload image'}
      </button>
      {uploadProgress !== null && (
        <div className="evidence-upload-progress" role="status" aria-live="polite">
          <span>Uploading… {uploadProgress}%</span>
          <progress aria-label={`Uploading ${label.toLowerCase()} image`} max={100} value={uploadProgress} />
        </div>
      )}
      {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
      {uploadNotice && <p className="save-notice" role="status">{uploadNotice}</p>}
      <p className="evidence-upload-card__hint">JPEG, PNG or WebP · up to 8 MB · one current image per side</p>
    </section>
  )
}
