import { createFileRoute, redirect } from '@tanstack/react-router'
import { AdminLayout } from '@/layout/AdminLayout'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { getToken } from '@/utils/handleToken'

export const Route = createFileRoute('/_auth')({
  beforeLoad: async ({ location }) => {
    if (!getToken()) {
      throw redirect({
        to: '/login',
        search: { redirect: location.pathname + location.searchStr },
      })
    }
    const auth = useAuthStore.getState()
    if (!auth.roles.length) {
      try {
        await auth.fetchUser()
        await usePermissionStore.getState().generateRoutes()
      }
      catch {
        await auth.logout()
        throw redirect({
          to: '/login',
          search: { redirect: location.pathname + location.searchStr },
        })
      }
    }
  },
  component: AdminLayout,
})
