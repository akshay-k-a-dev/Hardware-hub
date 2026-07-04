import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import AppTopbar from '../components/AppTopbar'
import './AppLayout.css'

export default function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-content">
        <AppTopbar />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
