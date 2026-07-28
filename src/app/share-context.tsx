import { createContext, useContext } from 'react'
import type { ShareRepository } from '@/core/share.port'

const ShareContext = createContext<ShareRepository | null>(null)

export function ShareProvider({
  shares,
  children,
}: {
  shares: ShareRepository
  children: React.ReactNode
}) {
  return <ShareContext.Provider value={shares}>{children}</ShareContext.Provider>
}

export function useShares(): ShareRepository {
  const shares = useContext(ShareContext)
  if (shares === null) {
    throw new Error('useShares must be used inside a ShareProvider')
  }
  return shares
}
