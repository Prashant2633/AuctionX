import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies.token
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey')
    const user = await User.findOne({ walletAddress: decoded.userId })
    
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: User not found' })
    }

    req.user = user
    next()
  } catch (error) {
    console.error('Auth Middleware Error:', error)
    return res.status(401).json({ error: 'Unauthorized: Invalid token' })
  }
}

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Requires admin privileges' })
  }
  next()
}
