import { Outlet } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import AppTopbar from '../components/AppTopbar'
import './AppLayout.css'

export default function AdminLayout() {
  return (
    <div className="app-layout">
      <AdminSidebar />
      <div className="app-content">
        <AppTopbar isAdmin />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
