import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DashboardPage } from './pages/DashboardPage'
import { EditIssuePage } from './pages/EditIssuePage'
import { IssueDetailPage } from './pages/IssueDetailPage'
import { IssuesPage } from './pages/IssuesPage'
import { ReportIssuePage } from './pages/ReportIssuePage'
import { AppShell } from './layouts/AppShell'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route element={<DashboardPage />} path="/" />
          <Route element={<IssuesPage />} path="/issues" />
          <Route element={<ReportIssuePage />} path="/issues/new" />
          <Route element={<IssueDetailPage />} path="/issues/:issueId" />
          <Route element={<EditIssuePage />} path="/issues/:issueId/edit" />
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
      </AppShell>
    </BrowserRouter>
  )
}

export default App
