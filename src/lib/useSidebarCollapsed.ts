import { useCallback, useState } from 'react'

const STORAGE_KEY = 'albon-sidebar'
/** Below this width the sidebar starts collapsed until the user chooses otherwise. */
const AUTO_COLLAPSE_BELOW = 1280

function initialCollapsed(): boolean {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'collapsed') return true
  if (saved === 'expanded') return false
  return window.innerWidth < AUTO_COLLAPSE_BELOW
}

/** Collapsed (icons only) or expanded sidebar; the choice stays on this device. */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      localStorage.setItem(STORAGE_KEY, next ? 'collapsed' : 'expanded')
      return next
    })
  }, [])
  return { collapsed, toggle }
}
