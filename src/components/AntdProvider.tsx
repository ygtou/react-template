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
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  )
}
