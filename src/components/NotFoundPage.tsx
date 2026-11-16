import { Button, Result } from 'antd'
import { router } from '@/router'

export function NotFoundPage() {
  return (
    <Result
      status="404"
      title="404"
      subTitle="页面不存在"
      extra={<Button type="primary" onClick={() => void router.navigate({ to: '/' })}>返回首页</Button>}
    />
  )
}
