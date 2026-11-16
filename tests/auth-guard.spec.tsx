import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AntdProvider } from '@/components/AntdProvider'
import { routes } from '@/router'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { removeToken, setToken } from '@/utils/handleToken'

vi.mock('@/api/login', () => ({
  login: vi.fn(),
  getInfo: vi.fn(),
  getRouters: vi.fn(),
  logout: vi.fn(),
}))

interface MountedRouter {
  router: ReturnType<typeof createMemoryRouter>
  root: ReturnType<typeof createRoot>
  container: HTMLDivElement
}

async function mountRouter(initial = '/'): Promise<MountedRouter> {
  const router = createMemoryRouter(routes, {
    initialEntries: [initial],
  })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(
      <AntdProvider>
        <RouterProvider router={router} />
      </AntdProvider>,
    )
  })
  return { router, root, container }
}

async function unmountRouter(mounted?: MountedRouter) {
  if (!mounted)
    return
  await act(async () => {
    mounted.root.unmount()
  })
  mounted.container.remove()
}

describe('auth guard', () => {
  let mounted: MountedRouter | undefined

  beforeEach(() => {
    sessionStorage.clear()
    removeToken()
    useAuthStore.getState().resetState()
    usePermissionStore.getState().resetRoutes()
  })

  afterEach(async () => {
    await unmountRouter(mounted)
    mounted = undefined
  })

  it('redirects unauthenticated visits to login', async () => {
    mounted = await mountRouter('/system/user')
    expect(mounted.router.state.location.pathname).toBe('/login')
    expect(new URLSearchParams(mounted.router.state.location.search).get('redirect')).toBe('/system/user')
  })

  it('allows visiting the login page without a token', async () => {
    mounted = await mountRouter('/login')
    expect(mounted.router.state.location.pathname).toBe('/login')
  })

  it('keeps a token-backed session from bouncing to login', async () => {
    const { getInfo, getRouters } = await import('@/api/login')
    vi.mocked(getInfo).mockResolvedValue({
      user: { userId: 1, userName: 'admin', nickName: '管理员' },
      roles: ['admin'],
      permissions: ['*:*:*'],
    } as never)
    vi.mocked(getRouters).mockResolvedValue([])
    setToken('tok-1')

    mounted = await mountRouter('/')
    expect(mounted.router.state.location.pathname).toBe('/')
    expect(useAuthStore.getState().name).toBe('admin')
  })
})
