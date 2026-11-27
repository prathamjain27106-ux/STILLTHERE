import { Activity, ClipboardList, LayoutDashboard, SquarePen } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { BrandMark } from './BrandMark'

const navigation = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Issues', to: '/issues', icon: ClipboardList, end: true },
  { label: 'Report an issue', to: '/issues/new', icon: SquarePen, end: true },
  { label: 'Local pulse', to: '/#local-pulse', icon: Activity, end: true },
]

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <BrandMark inverse />
      </div>

      <div className="sidebar__eyebrow">YOUR SPACE</div>
      <nav className="sidebar__nav" aria-label="Main navigation">
        {navigation.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
            end={end}
            key={label}
            to={to}
          >
            <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <div className="neighborhood-card">
          <span className="neighborhood-card__label">YOUR NEIGHBORHOOD</span>
          <span className="neighborhood-card__name">Oakwood District</span>
          <span className="neighborhood-card__location">Portland, OR <span aria-hidden="true">/</span> 97205</span>
          <Link to="/#local-pulse">Explore local pulse</Link>
        </div>
        <div className="profile-row">
          <span className="profile-avatar" aria-hidden="true">AM</span>
          <span className="profile-row__details">
            <strong>Alex Morgan</strong>
            <span>Neighborhood member</span>
          </span>
          <span className="profile-row__menu" aria-hidden="true">...</span>
        </div>
      </div>
    </aside>
  )
}
