import { useState, useEffect, useCallback } from 'react'
import { ethers } from 'ethers'
import { useWallet } from '../context/WalletContext'
import addresses from '../contracts/addresses.json'
import AuctionFactoryABI from '../contracts/abis/AuctionFactory.json'
import DutchAuctionABI from '../contracts/abis/DutchAuction.json'
import BlindAuctionABI from '../contracts/abis/BlindAuction.json'
import FractionalAuctionABI from '../contracts/abis/FractionalAuction.json'

const ABIS = {
  factory:    AuctionFactoryABI,
  dutch:      DutchAuctionABI,
  blind:      BlindAuctionABI,
  fractional: FractionalAuctionABI,
}

export function useContract(type) {
  const { signer, provider } = useWallet()

  const getContract = useCallback((address) => {
    const abi = ABIS[type.toLowerCase()]
    if (!abi) throw new Error(`Unknown contract type: ${type}`)
    const signerOrProvider = signer || provider
    if (!signerOrProvider) throw new Error('No provider available')
    return new ethers.Contract(address, abi, signerOrProvider)
  }, [type, signer, provider])

  const getFactory = useCallback(() => {
    if (!addresses?.factory) throw new Error('Factory address not found. Deploy contracts first.')
    return getContract(addresses.factory)
  }, [getContract])

  return { getContract, getFactory, factoryAddress: addresses?.factory }
}

/**
 * Hook that fetches and auto-refreshes on-chain auction state
 */
export function useAuctionData(address, type) {
  const { provider, signer } = useWallet()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!address || !type) return
    const signerOrProvider = signer || provider || new ethers.JsonRpcProvider('http://127.0.0.1:8545')
    try {
      setLoading(true)
      let result = {}

      if (type === 'DUTCH') {
        const c = new ethers.Contract(address, DutchAuctionABI, signerOrProvider)
        const [assetName, assetURI, startPrice, reservePrice, startTime, duration,
               seller, winner, finalPrice, settled, price, timeLeft] = await Promise.all([
          c.assetName(), c.assetURI(), c.startPrice(), c.reservePrice(),
          c.startTime(), c.duration(), c.seller(), c.winner(), c.finalPrice(),
          c.settled(), c.currentPrice(), c.timeRemaining()
        ])
        result = { assetName, assetURI, startPrice, reservePrice, startTime, duration,
                   seller, winner, finalPrice, settled, currentPrice: price, timeRemaining: timeLeft }
      }

      if (type === 'BLIND') {
        const c = new ethers.Contract(address, BlindAuctionABI, signerOrProvider)
        const [assetName, assetURI, seller, biddingEnd, revealEnd, reservePrice,
               highestBidder, highestBid, settled] = await Promise.all([
          c.assetName(), c.assetURI(), c.seller(), c.biddingEnd(), c.revealEnd(),
          c.reservePrice(), c.highestBidder(), c.highestBid(), c.settled()
        ])
        result = { assetName, assetURI, seller, biddingEnd, revealEnd, reservePrice,
                   highestBidder, highestBid, settled }
      }

      if (type === 'FRACTIONAL') {
        const c = new ethers.Contract(address, FractionalAuctionABI, signerOrProvider)
        const [assetName, assetURI, seller, targetPrice, totalTokens, deadline,
               totalRaised, finalized, refundMode, progress] = await Promise.all([
          c.assetName(), c.assetURI(), c.seller(), c.targetPrice(), c.totalTokens(),
          c.deadline(), c.totalRaised(), c.finalized(), c.refundMode(), c.fundingProgress()
        ])
        result = { assetName, assetURI, seller, targetPrice, totalTokens, deadline,
                   totalRaised, finalized, refundMode, fundingProgress: progress }
      }

      setData(result)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [address, type, provider, signer])

  useEffect(() => {
    refresh()
    const interval = setInterval(refresh, 10000) // refresh every 10s
    return () => clearInterval(interval)
  }, [refresh])

  return { data, loading, error, refresh }
}
