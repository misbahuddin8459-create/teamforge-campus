import { createContext, useContext, useMemo } from 'react'

const TEAMFORGE_KIT_VALUE = {
  scheme: 'dark',
  theme: 'organic-editorial',
  accent: { id: 'amber', label: 'Sunlight Amber', hex: '#E5A93C' },
  leaf: { id: 'leaf', label: 'Botanical Leaf Green', hex: '#4ADE80' },
  coastal: { id: 'coastal', label: 'Coastal Mist Teal', hex: '#2DD4BF' },
  surface: { bg: '#0B1410', ocean: '#0C2122', card: 'rgba(19, 34, 27, 0.75)', fg: '#F2EFE9', muted: '#9BB0A3' },
  radius: 18,
}

const KitContext = createContext(TEAMFORGE_KIT_VALUE)

export function KitProvider({ children }) {
  const value = useMemo(() => TEAMFORGE_KIT_VALUE, [])
  return <KitContext.Provider value={value}>{children}</KitContext.Provider>
}

export function useKit() {
  return useContext(KitContext)
}
