import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import BottomNav from './BottomNav'
import LocationBanner from './LocationBanner'
import Footer from './Footer'

export default function Layout() {
  const location = useLocation()
  const hideFooter = location.pathname === '/'
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <LocationBanner />
      <main className="flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>
      {!hideFooter && <Footer />}
      <BottomNav />
    </div>
  )
}

