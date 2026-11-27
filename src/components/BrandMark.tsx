import { MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

interface BrandMarkProps {
  inverse?: boolean
}

export function BrandMark({ inverse = false }: BrandMarkProps) {
  return (
    <Link className={`brand-mark${inverse ? ' brand-mark--inverse' : ''}`} to="/" aria-label="STILLTHERE home">
      <span className="brand-mark__icon" aria-hidden="true">
        <MapPin size={19} strokeWidth={2.2} />
      </span>
      <span className="brand-mark__word">STILLTHERE</span>
    </Link>
  )
}
