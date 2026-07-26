import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/global.css'
import NetworkDashboardPage from '../features/network-dashboard/components/NetworkDashboardPage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <NetworkDashboardPage />
  </StrictMode>,
)
