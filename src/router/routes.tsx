import type { LoaderFunctionArgs, RouteObject } from 'react-router'
import { redirect } from 'react-router'
import { AdminLayout } from '@/layout/AdminLayout'
import { DashboardPage } from '@/pages'
import { CountPage } from '@/pages/count'
import { LoginPage } from '@/pages/login'
import { DeptPage } from '@/pages/system/dept'
import { DictTypePage } from '@/pages/system/dict'
import { DictDataRoute } from '@/pages/system/dict-data'
import { LogininforPage } from '@/pages/system/log/logininfor'
import { OperlogPage } from '@/pages/system/log/operlog'
import { MenuPage } from '@/pages/system/menu'
import { RolePage } from '@/pages/system/role'
import { UserPage } from '@/pages/system/user'
import { DynamicView } from '@/router/DynamicView'
import { RootError, RootLayout } from '@/router/RootLayout'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { getToken } from '@/utils/handleToken'

function loginRedirectTarget(request: Request) {
  const url = new URL(request.url)
  return url.pathname + url.search
}

export async function requireAuthLoader({ request }: LoaderFunctionArgs) {
  if (!getToken()) {
    throw redirect(`/login?redirect=${encodeURIComponent(loginRedirectTarget(request))}`)
  }

  const auth = useAuthStore.getState()
  if (!auth.roles.length) {
    try {
      await auth.fetchUser()
      await usePermissionStore.getState().generateRoutes()
    }
    catch {
      await auth.logout()
      throw redirect(`/login?redirect=${encodeURIComponent(loginRedirectTarget(request))}`)
    }
  }

  return null
}

export async function loginLoader({ request }: LoaderFunctionArgs) {
  if (!getToken())
    return null

  const url = new URL(request.url)
  const redirectTo = url.searchParams.get('redirect') || '/'
  throw redirect(redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/')
}

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    HydrateFallback: () => null,
    errorElement: <RootError />,
    children: [
      {
        path: 'login',
        loader: loginLoader,
        Component: LoginPage,
      },
      {
        loader: requireAuthLoader,
        Component: AdminLayout,
        children: [
          { index: true, Component: DashboardPage },
          { path: 'count', Component: CountPage },
          { path: 'system/user', Component: UserPage },
          { path: 'system/role', Component: RolePage },
          { path: 'system/menu', Component: MenuPage },
          { path: 'system/dept', Component: DeptPage },
          { path: 'system/dict', Component: DictTypePage },
          { path: 'system/dict-data/index/:dictId', Component: DictDataRoute },
          { path: 'system/log/operlog', Component: OperlogPage },
          { path: 'system/log/logininfor', Component: LogininforPage },
          { path: '*', Component: DynamicView },
        ],
      },
    ],
  },
]
