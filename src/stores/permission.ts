import type { RouterRecord } from '@/types/system'
import { create } from 'zustand'
import { getRouters } from '@/api/login'
import { HOME_ROUTE } from '@/utils/menuPath'

interface PermissionState {
  routes: RouterRecord[]
  addRoutes: RouterRecord[]
  sidebarRouters: RouterRecord[]
  resetRoutes: () => void
  generateRoutes: () => Promise<RouterRecord[]>
}

export const usePermissionStore = create<PermissionState>()((set, get) => ({
  routes: [],
  addRoutes: [],
  sidebarRouters: [],
  resetRoutes: () => {
    set({ routes: [], addRoutes: [], sidebarRouters: [] })
  },
  generateRoutes: async () => {
    const data = (await getRouters()) ?? []
    const addRoutes = data
    set({
      addRoutes,
      routes: [HOME_ROUTE, ...addRoutes],
      sidebarRouters: [HOME_ROUTE, ...addRoutes],
    })
    return get().addRoutes
  },
}))
