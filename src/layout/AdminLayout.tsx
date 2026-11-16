import type { MenuProps } from 'antd'
import type { RouterRecord } from '@/types/system'
import { LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import { Breadcrumb, Button, Dropdown, Layout, Menu } from 'antd'
import { useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useTheme } from '@/hooks/useTheme'
import { MenuIcon } from '@/layout/menuIcons'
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
  const navigate = useNavigate()
  const { pathname } = useLocation()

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
    await navigate('/login')
  }

  return (
    <Layout className="admin-layout">
      <Sider
        className="admin-sider"
        trigger={null}
        collapsible
        collapsed={collapsed}
        theme="light"
        width={230}
        collapsedWidth={64}
      >
        <div className="admin-logo">
          {collapsed ? '管' : '管理系统'}
        </div>
        <Menu
          theme="light"
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={items}
          onClick={({ key }) => {
            if (isExternal(key))
              return
            void navigate(key)
          }}
        />
      </Sider>
      <Layout style={{ background: 'transparent' }}>
        <Header className="admin-header">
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
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
