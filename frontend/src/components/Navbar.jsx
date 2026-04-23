import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useWallet } from '../context/WalletContext'
import { Gavel, Compass, PlusCircle, LayoutDashboard, Wallet, LogOut, Menu, X, Zap, Shield } from 'lucide-react'
import { useState } from 'react'

const PUBLIC_LINKS = [
  { to: '/',         label: 'Home',     icon: Zap           },
  { to: '/explore',  label: 'Explore',  icon: Compass       },
  { to: '/portfolio',label: 'Portfolio',icon: LayoutDashboard},
]

export default function Navbar() {
  const { isConnected, connect, disconnect, shortAddress, balance, isConnecting, isAdmin } = useWallet()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [...PUBLIC_LINKS]
  if (isAdmin) {
    navLinks.push({ to: '/create', label: 'Create', icon: PlusCircle })
    navLinks.push({ to: '/admin', label: 'Admin', icon: Shield })
  }


  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(10,10,20,0.8)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
    }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68 }}>
          {/* Logo */}
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <img src="/logo.png" alt="AuctionX Logo" style={{ width: 36, height: 36, borderRadius: 10, objectFit: 'cover' }} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 20 }}>
              <span className="gradient-text">Auction</span>
              <span style={{ color: '#94a3b8' }}>X</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav style={{ display: 'flex', gap: 4 }} className="desktop-nav">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const active = pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 16px',
                    borderRadius: 10,
                    textDecoration: 'none',
                    fontSize: 14,
                    fontWeight: active ? 600 : 500,
                    color: active ? '#a78bfa' : '#94a3b8',
                    background: active ? 'rgba(124,58,237,0.12)' : 'transparent',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={e => { if (!active) { e.currentTarget.style.color = '#e2e8f0'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)' } }}
                  onMouseLeave={e => { if (!active) { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'transparent' } }}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* Wallet button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {isConnected ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'rgba(124,58,237,0.12)',
                  border: '1px solid rgba(124,58,237,0.3)',
                  borderRadius: 10, padding: '8px 14px',
                }}>
                  <div style={{ width: 8, height: 8, background: '#10b981', borderRadius: '50%', boxShadow: '0 0 8px #10b981' }} />
                  <span style={{ color: '#a78bfa', fontSize: 14, fontWeight: 600 }}>{shortAddress}</span>
                  {isAdmin && <span style={{ background: '#7c3aed', color: 'white', fontSize: 10, padding: '2px 6px', borderRadius: 4, marginLeft: 4 }}>ADMIN</span>}
                  <span style={{ color: '#64748b', fontSize: 12, marginLeft: 6 }}>|</span>
                  <span style={{ color: '#94a3b8', fontSize: 13 }}>{balance} ETH</span>
                </div>
                <button
                  id="disconnect-btn"
                  onClick={disconnect}
                  className="btn-secondary"
                  style={{ padding: '8px 12px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                  title="Disconnect"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <motion.button
                id="connect-wallet-btn"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="btn-primary"
                onClick={connect}
                disabled={isConnecting}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Wallet size={16} />
                {isConnecting ? 'Signing in...' : 'Login (SIWE)'}
              </motion.button>
            )}

            {/* Mobile menu toggle */}
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(v => !v)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              overflow: 'hidden',
              borderTop: '1px solid rgba(255,255,255,0.06)',
              background: 'rgba(10,10,20,0.95)',
            }}
          >
            <div style={{ padding: '12px 24px 20px' }}>
              {navLinks.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '12px 0', textDecoration: 'none',
                    color: pathname === to ? '#a78bfa' : '#94a3b8',
                    fontSize: 15, fontWeight: 500,
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                  }}
                >
                  <Icon size={18} /> {label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media (min-width: 768px) { .mobile-menu-btn { display: none !important; } .desktop-nav { display: flex !important; } }
        @media (max-width: 767px) { .desktop-nav { display: none !important; } }
      `}</style>
    </header>
  )
}
