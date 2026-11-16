import type { ComponentType } from 'react'
import { NotFoundPage } from '@/components/NotFoundPage'
import { DashboardPage } from '@/pages/_auth/index'
import { DeptPage } from '@/pages/_auth/system/dept/index'
import { DictTypePage } from '@/pages/_auth/system/dict/index'
import { LogininforPage } from '@/pages/_auth/system/log/logininfor/index'
import { OperlogPage } from '@/pages/_auth/system/log/operlog/index'
import { MenuPage } from '@/pages/_auth/system/menu/index'
import { RolePage } from '@/pages/_auth/system/role/index'
import { UserPage } from '@/pages/_auth/system/user/index'

export const viewComponentMap: Record<string, ComponentType> = {
  'dashboard/index': DashboardPage,
  'system/user/index': UserPage,
  'system/role/index': RolePage,
  'system/menu/index': MenuPage,
  'system/dept/index': DeptPage,
  'system/dict/index': DictTypePage,
  'monitor/operlog/index': OperlogPage,
  'monitor/logininfor/index': LogininforPage,
}

export function resolveView(component?: string) {
  if (!component)
    return NotFoundPage
  const normalized = component.replace(/^\/+/, '').replace(/\.tsx?$/, '')
  return viewComponentMap[normalized] ?? NotFoundPage
}
