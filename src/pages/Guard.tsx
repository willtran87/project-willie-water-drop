import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { isBackFromUpdate, useLatestVersion } from '../latestVersion'

const OPENING = '/opening'

const GuardContext = createContext({ hasChosen: false, letIn: () => {} })

/** Every time the game is loaded, whatever the address, the choice between playing the opening and skipping it comes first. Both lead to the title screen. Only a new version of the game goes there by itself. */
export function Guard({ children }: { children: ReactNode }) {
  const [hasChosen, setChosen] = useState(isBackFromUpdate)
  useLatestVersion()
  const { pathname } = useLocation()
  const letIn = useCallback(() => setChosen(true), [])
  const guard = useMemo(() => ({ hasChosen, letIn }), [hasChosen, letIn])
  return (
    <GuardContext value={guard}>
      {hasChosen || pathname === OPENING ? children : <Navigate to={OPENING} replace />}
    </GuardContext>
  )
}

export const useGuard = () => useContext(GuardContext)
