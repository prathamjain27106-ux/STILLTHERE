import { Bell, ChevronDown, Search } from 'lucide-react'
import { Link } from 'react-router-dom'

export function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar__context">
        <span className="topbar__label">CIVIC ACCOUNTABILITY, TOGETHER</span>
        <span className="topbar__location"><span className="status-dot" /> Oakwood District</span>
      </div>
      <div className="topbar__actions">
        <Link className="icon-button" to="/issues" aria-label="Search issues" title="Search issues">
          <Search size={18} strokeWidth={1.8} />
        </Link>
        <button className="icon-button notification-button" type="button" aria-label="Notifications (coming soon)" title="Notifications are coming soon">
          <Bell size={18} strokeWidth={1.8} />
          <span className="notification-button__dot" />
        </button>
        <span className="topbar__divider" />
        <button className="account-button" type="button" aria-label="Account options (coming soon)" title="Account options are coming soon">
          <span className="profile-avatar profile-avatar--small" aria-hidden="true">AM</span>
          <ChevronDown size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
