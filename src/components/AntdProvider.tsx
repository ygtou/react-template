import type { ReactNode } from 'react'
import { theme as antdTheme, App, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useThemeStore } from '@/stores/theme'

export function AntdProvider({ children }: { children: ReactNode }) {
  const isDark = useThemeStore(s => s.theme === 'dark')

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: '#1A82E3',
          colorInfo: '#1A82E3',
          borderRadius: 6,
          fontFamily: 'Microsoft YaHei, PingFang SC, Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif',
        },
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  )
}
