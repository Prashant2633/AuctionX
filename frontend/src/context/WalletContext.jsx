import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { ethers } from 'ethers'
import toast from 'react-hot-toast'

const WalletContext = createContext(null)

export function WalletProvider({ children }) {
  const [account, setAccount]           = useState(null)
  const [provider, setProvider]         = useState(null)
  const [signer, setSigner]             = useState(null)
  const [chainId, setChainId]           = useState(null)
  const [balance, setBalance]           = useState('0')
  const [isConnecting, setIsConnecting] = useState(false)
  const [userRole, setUserRole]         = useState(null) // 'admin' or 'user'
  const [isAuthChecking, setIsAuthChecking] = useState(true)

  const updateBalance = useCallback(async (addr, prov) => {
    try {
      const b = await prov.getBalance(addr)
      setBalance(parseFloat(ethers.formatEther(b)).toFixed(4))
    } catch (err) {
      console.error("Balance fetch error:", err);
    }
  }, [])

  const ensureLocalNetwork = async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x7A69' }] // 31337 in hex
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x7A69',
            chainName: 'Hardhat Localhost (AuctionX)',
            rpcUrls: ['http://127.0.0.1:8545'],
            nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }
          }]
        });
      }
    }
  }


  // Check valid session on load
  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.user) {
          setUserRole(data.user.role)
          setAccount(data.user.address)
        }
      })
      .finally(() => setIsAuthChecking(false))
  }, [])

  const authenticateWithBackend = async (addr, sgn) => {
    try {
      // 1. Get Nonce
      const nonceRes = await fetch(`/api/auth/nonce?address=${addr}`)
      if (!nonceRes.ok) throw new Error('Failed to fetch nonce')
      const { nonce } = await nonceRes.json()

      // 2. Prompt user to sign message
      const message = `Welcome to AuctionX!\n\nClick to sign in and accept the Terms of Service.\n\nThis request will not trigger a blockchain transaction or cost any gas fees.\n\nWallet address:\n${addr.toLowerCase()}\n\nNonce:\n${nonce}`
      const signature = await sgn.signMessage(message)

      // 3. Verify signature with backend
      const verifyRes = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: addr, signature })
      })
      const verifyData = await verifyRes.json()

      if (!verifyRes.ok) throw new Error(verifyData.error || 'Verification failed')
      
      setUserRole(verifyData.user.role)
      toast.success(`Welcome back! Role: ${verifyData.user.role}`)
      return true
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Authentication failed. Please try again.')
      return false
    }
  }

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      toast.error('MetaMask not detected! Please install MetaMask.')
      return
    }
    setIsConnecting(true)
    try {
      const prov     = new ethers.BrowserProvider(window.ethereum)
      const accounts = await prov.send('eth_requestAccounts', [])
      const sgn      = await prov.getSigner()
      const net      = await prov.getNetwork()
      const addr     = accounts[0]

      // Authenticate with backend before establishing full connection state
      const authSuccess = await authenticateWithBackend(addr, sgn)
      if (!authSuccess) return

      await ensureLocalNetwork()

      setProvider(prov)
      setSigner(sgn)
      setAccount(addr)
      setChainId(Number(net.chainId))
      await updateBalance(addr, prov)
    } catch (err) {
      toast.error(err.message || 'Failed to connect wallet')
    } finally {
      setIsConnecting(false)
    }
  }, [updateBalance])

  const disconnect = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {}
    setAccount(null); setProvider(null); setSigner(null); setChainId(null); setBalance('0'); setUserRole(null)
    toast('Logged out securely')
  }, [])

  // Setup auto connection/listeners if session exists
  useEffect(() => {
    if (!window.ethereum || !account) return
    const prov = new ethers.BrowserProvider(window.ethereum)
    prov.getSigner().then(s => setSigner(s)).catch(() => {})
    prov.getNetwork().then(n => setChainId(Number(n.chainId))).catch(() => {})
    updateBalance(account, prov)

    const onAccountsChanged = (accounts) => {
      // If user changes account in MetaMask, require re-authentication
      if (accounts.length === 0 || accounts[0].toLowerCase() !== account.toLowerCase()) {
        disconnect()
        if (accounts.length > 0) toast('Wallet changed. Please log in again.')
      }
    }
    window.ethereum.on('accountsChanged', onAccountsChanged)
    window.ethereum.on('chainChanged', () => window.location.reload())
    return () => {
      if (window.ethereum?.removeListener) {
        window.ethereum.removeListener('accountsChanged', onAccountsChanged)
        window.ethereum.removeListener('chainChanged', () => {})
      }
    }
  }, [account, disconnect, updateBalance])

  const shortAddress = account
    ? `${account.slice(0, 6)}...${account.slice(-4)}`
    : null

  return (
    <WalletContext.Provider value={{
      account, provider, signer, chainId, balance, userRole, isAuthChecking,
      isConnecting, connect, disconnect, shortAddress,
      isConnected: !!account,
      isAdmin: userRole === 'admin'
    }}>
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet() {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be used inside WalletProvider')
  return ctx
}
