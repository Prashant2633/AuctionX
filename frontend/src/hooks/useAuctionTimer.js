import { useState, useEffect, useRef } from 'react'

/**
 * Countdown timer hook
 * @param {number} endTime - Unix timestamp (seconds) when auction ends
 * @returns {{ days, hours, minutes, seconds, isExpired, formatted }}
 */
export function useAuctionTimer(endTime) {
  const [remaining, setRemaining] = useState(0)
  const intervalRef = useRef(null)

  useEffect(() => {
    const calc = () => {
      const now = Math.floor(Date.now() / 1000)
      const diff = endTime - now
      setRemaining(diff > 0 ? diff : 0)
    }
    calc()
    intervalRef.current = setInterval(calc, 1000)
    return () => clearInterval(intervalRef.current)
  }, [endTime])

  const days    = Math.floor(remaining / 86400)
  const hours   = Math.floor((remaining % 86400) / 3600)
  const minutes = Math.floor((remaining % 3600) / 60)
  const seconds = remaining % 60

  const pad = (n) => String(n).padStart(2, '0')
  let formatted = ''
  if (days > 0)         formatted = `${days}d ${pad(hours)}h ${pad(minutes)}m`
  else if (hours > 0)   formatted = `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
  else                  formatted = `${pad(minutes)}m ${pad(seconds)}s`

  return { days, hours, minutes, seconds, isExpired: remaining === 0, formatted, remaining }
}
