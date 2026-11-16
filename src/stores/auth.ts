import { create } from 'zustand'
import { getInfo, login as loginApi, logout as logoutApi } from '@/api/login'
import { getToken, removeToken, setToken } from '@/utils/handleToken'

interface AuthState {
  id: number
  name: string
  nickName: string
  avatar: string
  roles: string[]
  permissions: string[]
  resetState: () => void
  login: (username: string, password: string) => Promise<void>
  fetchUser: () => Promise<void>
  logout: () => Promise<void>
}

const emptyState = {
  id: 0,
  name: '',
  nickName: '',
  avatar: '',
  roles: [] as string[],
  permissions: [] as string[],
}

export const useAuthStore = create<AuthState>()(set => ({
  ...emptyState,
  resetState: () => {
    set({ ...emptyState })
  },
  login: async (username, password) => {
    const res = await loginApi(username, password)
    if (!res?.token)
      throw new Error('登录响应缺少 token')
    setToken(res.token)
  },
  fetchUser: async () => {
    const res = await getInfo()
    const user = res.user
    set({
      roles: res.roles?.length ? res.roles : ['ROLE_DEFAULT'],
      permissions: res.permissions ?? [],
      id: user.userId,
      name: user.userName,
      nickName: user.nickName,
      avatar: user.avatar || '',
    })
  },
  logout: async () => {
    try {
      if (getToken())
        await logoutApi()
    }
    catch {
      // 远端失败也清本地会话
    }
    finally {
      removeToken()
      set({ ...emptyState })
      const { usePermissionStore } = await import('@/stores/permission')
      usePermissionStore.getState().resetRoutes()
    }
  },
}))
