import { createFileRoute } from '@tanstack/react-router'
import { Card, Typography } from 'antd'
import { useAuthStore } from '@/stores/auth'

/**
 * 权限路由都写在 _auth 目录下
 */
export const Route = createFileRoute('/_auth/')({
  component: DashboardPage,
})

export function DashboardPage() {
  const nickName = useAuthStore(s => s.nickName)
  const name = useAuthStore(s => s.name)

  return (
    <Card>
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        欢迎，
        {nickName || name || '用户'}
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        这是系统管理首页。请从左侧菜单进入用户、角色、菜单、部门、字典和日志管理。
      </Typography.Paragraph>
    </Card>
  )
}
