import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routeTree } from '@/routeTree.gen'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { removeToken, setToken } from '@/utils/handleToken'

vi.mock('@/api/login', () => ({
  login: vi.fn(),
  getInfo: vi.fn(),
  getRouters: vi.fn(),
  logout: vi.fn(),
}))

function createTestRouter(initial = '/') {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initial] }),
  })
}

describe('auth guard', () => {
  beforeEach(() => {
    sessionStorage.clear()
    removeToken()
    useAuthStore.getState().resetState()
    usePermissionStore.getState().resetRoutes()
  })

  it('redirects unauthenticated visits to login', async () => {
    const router = createTestRouter('/system/user')
    await router.load()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search.redirect).toBe('/system/user')
  })

  it('allows visiting the login page without a token', async () => {
    const router = createTestRouter('/login')
    await router.load()
    expect(router.state.location.pathname).toBe('/login')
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

    const router = createTestRouter('/')
    await router.load()
    expect(router.state.location.pathname).toBe('/')
    expect(useAuthStore.getState().name).toBe('admin')
  })
})
