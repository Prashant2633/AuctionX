import express from 'express'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import { ethers } from 'ethers'
import User from '../models/User.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = express.Router()
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey'

// Hardcoded admin addresses for demonstration
const ADMIN_ADDRESSES = ['0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266'] // default hardhat account 0

const generateNonce = () => crypto.randomBytes(16).toString('hex')

// 1. Get Nonce for a wallet address
router.get('/nonce', async (req, res) => {
  try {
    const { address } = req.query
    if (!address) return res.status(400).json({ error: 'Address is required' })

    const lowerAddress = address.toLowerCase()
    let user = await User.findOne({ walletAddress: lowerAddress })
    
    const nonce = generateNonce()
    
    if (user) {
      user.nonce = nonce
      await user.save()
    } else {
      const role = ADMIN_ADDRESSES.includes(lowerAddress) ? 'admin' : 'user'
      user = await User.create({
        walletAddress: lowerAddress,
        role,
        nonce
      })
    }
    
    res.json({ nonce: user.nonce })
  } catch (error) {
    console.error('Nonce Error:', error)
    res.status(500).json({ error: 'Failed to generate nonce' })
  }
})

// 2. Verify signature and login
router.post('/verify', async (req, res) => {
  try {
    const { address, signature } = req.body
    if (!address || !signature) return res.status(400).json({ error: 'Address and signature are required' })

    const lowerAddress = address.toLowerCase()
    const user = await User.findOne({ walletAddress: lowerAddress })
    if (!user) return res.status(404).json({ error: 'User not found. Request nonce first.' })

    const message = `Welcome to AuctionX!\n\nClick to sign in and accept the Terms of Service.\n\nThis request will not trigger a blockchain transaction or cost any gas fees.\n\nWallet address:\n${lowerAddress}\n\nNonce:\n${user.nonce}`
    
    const recoveredAddress = ethers.verifyMessage(message, signature)
    
    if (recoveredAddress.toLowerCase() !== lowerAddress) {
      return res.status(401).json({ error: 'Signature verification failed' })
    }

    // Update nonce to prevent replay attacks
    user.nonce = generateNonce()
    await user.save()

    const token = jwt.sign({ userId: user.walletAddress, role: user.role }, JWT_SECRET, { expiresIn: '1d' })

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    })

    res.json({ success: true, user: { address: user.walletAddress, role: user.role } })
  } catch (error) {
    console.error('Verify Error:', error)
    res.status(500).json({ error: 'Verification failed' })
  }
})

// 3. Get current session info
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: { address: req.user.walletAddress, role: req.user.role } })
})

// 4. Logout
router.post('/logout', (req, res) => {
  res.clearCookie('token')
  res.json({ success: true })
})

export default router
