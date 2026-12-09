import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UiState {
  sidebarCollapsed: boolean
  mobileSidebarOpen: boolean
  activeEventId: string | null
  pendingSyncCount: number
  isOnline: boolean
  darkMode: boolean
  globalSearchOpen: boolean

  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void
  toggleMobileSidebar: () => void
  setMobileSidebarOpen: (v: boolean) => void
  setActiveEventId: (id: string | null) => void
  setPendingSyncCount: (n: number) => void
  setIsOnline: (v: boolean) => void
  toggleDarkMode: () => void
  setGlobalSearchOpen: (v: boolean) => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      activeEventId: null,
      pendingSyncCount: 0,
      isOnline: navigator.onLine,
      darkMode: false,
      globalSearchOpen: false,

      toggleSidebar: () =>
        set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      toggleMobileSidebar: () =>
        set((s) => ({ mobileSidebarOpen: !s.mobileSidebarOpen })),
      setMobileSidebarOpen: (v) => set({ mobileSidebarOpen: v }),
      setActiveEventId: (id) => set({ activeEventId: id }),
      setPendingSyncCount: (n) => set({ pendingSyncCount: n }),
      setIsOnline: (v) => set({ isOnline: v }),
      toggleDarkMode: () =>
        set((s) => {
          const newDark = !s.darkMode
          if (newDark) {
            document.documentElement.classList.add('dark')
          } else {
            document.documentElement.classList.remove('dark')
          }
          return { darkMode: newDark }
        }),
      setGlobalSearchOpen: (v) => set({ globalSearchOpen: v }),
    }),
    {
      name: 'uniklife-ops-ui',
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed, darkMode: s.darkMode }),
    }
  )
)

// Apply persisted dark mode class on load
const initDarkMode = () => {
  const state = useUiStore.getState()
  if (state.darkMode) {
    document.documentElement.classList.add('dark')
  }
}
initDarkMode()
