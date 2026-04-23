import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import HomePage from './pages/HomePage'
import ExplorePage from './pages/ExplorePage'
import CreateAuctionPage from './pages/CreateAuctionPage'
import AuctionDetailPage from './pages/AuctionDetailPage'
import PortfolioPage from './pages/PortfolioPage'
import AdminDashboard from './pages/AdminDashboard'

// Decorative background orbs
function BackgroundOrbs() {
  return (
    <>
      <div className="orb" style={{ width: 600, height: 600, background: 'rgba(124,58,237,0.12)', top: -200, left: -200 }} />
      <div className="orb" style={{ width: 400, height: 400, background: 'rgba(6,182,212,0.08)',  top: 400,  right: -100 }} />
      <div className="orb" style={{ width: 300, height: 300, background: 'rgba(236,72,153,0.07)', bottom: 100, left: '40%' }} />
    </>
  )
}

export default function App() {
  return (
    <div className="relative min-h-screen bg-grid">
      <BackgroundOrbs />
      <div className="relative z-10">
        <Navbar />
        <Routes>
          <Route path="/"           element={<HomePage />}         />
          <Route path="/explore"    element={<ExplorePage />}      />
          <Route path="/create"     element={<CreateAuctionPage />}/>
          <Route path="/auction/:address" element={<AuctionDetailPage />} />
          <Route path="/portfolio"  element={<PortfolioPage />}    />
          <Route path="/admin"      element={<AdminDashboard />}   />
        </Routes>
      </div>
    </div>
  )
}
