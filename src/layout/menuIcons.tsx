import type { ReactNode } from 'react'
import {
  ApartmentOutlined,
  AppstoreOutlined,
  BookOutlined,
  DashboardOutlined,
  FileTextOutlined,
  FolderOutlined,
  SettingOutlined,
  TeamOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from '@ant-design/icons'

const iconMap: Record<string, ReactNode> = {
  'dashboard': <DashboardOutlined />,
  'system': <SettingOutlined />,
  'user': <UserOutlined />,
  'peoples': <TeamOutlined />,
  'tree-table': <UnorderedListOutlined />,
  'tree': <ApartmentOutlined />,
  'dict': <BookOutlined />,
  'log': <FolderOutlined />,
  'form': <FileTextOutlined />,
  'logininfor': <FileTextOutlined />,
}

export function MenuIcon({ name }: { name?: string }) {
  if (!name || name === '#')
    return <AppstoreOutlined />
  return iconMap[name] ?? <AppstoreOutlined />
}
