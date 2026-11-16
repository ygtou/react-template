import type { MenuProps } from 'antd'
import type { RouterRecord } from '@/types/system'
import { LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { Breadcrumb, Button, Dropdown, Layout, Menu, theme } from 'antd'
import { useMemo, useState } from 'react'
import { useTheme } from '@/hooks/useTheme'
import { MenuIcon } from '@/layout/menuIcons'
import { router } from '@/router'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { findViewByPath, resolveMenuPath, showingChildren } from '@/utils/menuPath'
import { isExternal } from '@/utils/validate'

const { Header, Sider, Content } = Layout

function toMenuItems(routes: RouterRecord[], basePath = ''): NonNullable<MenuProps['items']> {
  const items: NonNullable<MenuProps['items']> = []

  for (const item of routes) {
    if (item.hidden)
      continue

    const children = showingChildren(item)
    const title = item.meta?.title || item.name || ''
    const currentPath = resolveMenuPath(basePath, item.path)
    const onlyOneChild = children.length === 1 ? children[0] : undefined
    const flattenLeaf = Boolean(
      onlyOneChild
      && !showingChildren(onlyOneChild).length
      && !item.alwaysShow,
    ) || children.length === 0

    if (flattenLeaf) {
      const leafPath = onlyOneChild ? resolveMenuPath(currentPath, onlyOneChild.path) : currentPath
      const leafTitle = onlyOneChild?.meta?.title || title
      const iconName = onlyOneChild?.meta?.icon || item.meta?.icon
      items.push({
        key: leafPath,
        icon: <MenuIcon name={iconName} />,
        label: isExternal(leafPath)
          ? <a href={leafPath} target="_blank" rel="noreferrer">{leafTitle}</a>
          : leafTitle,
      })
      continue
    }

    items.push({
      key: currentPath,
      icon: <MenuIcon name={item.meta?.icon} />,
      label: title,
      children: toMenuItems(children, currentPath),
    })
  }

  return items
}

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { toggleTheme, isDark } = useTheme()
  const nickName = useAuthStore(s => s.nickName)
  const name = useAuthStore(s => s.name)
  const sidebarRouters = usePermissionStore(s => s.sidebarRouters)
  const pathname = useRouterState({ select: s => s.location.pathname })
  const { token } = theme.useToken()

  const items = useMemo(() => toMenuItems(sidebarRouters), [sidebarRouters])
  const view = useMemo(
    () => findViewByPath(sidebarRouters, pathname),
    [sidebarRouters, pathname],
  )

  const selectedKeys = useMemo(() => {
    const normalized = pathname.replace(/\/+$/, '') || '/'
    return [view?.activeMenu || view?.path || normalized]
  }, [pathname, view])

  const openKeys = useMemo(() => {
    const current = (selectedKeys[0] || '/').replace(/\/+$/, '') || '/'
    const parts = current.split('/').filter(Boolean)
    const keys: string[] = []
    let acc = ''
    for (const part of parts.slice(0, -1)) {
      acc += `/${part}`
      keys.push(acc)
    }
    return keys
  }, [selectedKeys])

  const crumbs = useMemo(() => {
    const normalized = pathname.replace(/\/+$/, '') || '/'
    if (normalized === '/')
      return [{ path: '/', title: '首页' }]
    const list = [{ path: '/', title: '首页' }]
    if (view?.title)
      list.push({ path: normalized, title: view.title })
    return list
  }, [pathname, view])

  async function onLogout() {
    await useAuthStore.getState().logout()
    await router.navigate({ to: '/login', search: { redirect: undefined } })
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed} theme="dark" width={210}>
        <div
          style={{
            height: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 600,
            letterSpacing: '0.04em',
          }}
        >
          {collapsed ? '管' : '管理系统'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={items}
          onClick={({ key }) => {
            if (isExternal(key))
              return
            void router.navigate({ to: key as never })
          }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            height: 50,
            lineHeight: '50px',
            padding: '0 16px',
            background: token.colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(v => !v)}
            />
            <Breadcrumb
              items={crumbs.map((item, index) => ({
                title: index === 0 ? <Link to="/">{item.title}</Link> : item.title,
              }))}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Button type="text" onClick={toggleTheme}>
              {isDark ? '浅色' : '深色'}
            </Button>
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'logout',
                    icon: <LogoutOutlined />,
                    label: '退出登录',
                    onClick: () => void onLogout(),
                  },
                ],
              }}
            >
              <span style={{ cursor: 'pointer' }}>{nickName || name || '用户'}</span>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 16 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
