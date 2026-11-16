import type { ComponentType } from 'react'
import { NotFoundPage } from '@/components/NotFoundPage'
import { DashboardPage } from '@/pages'
import { DeptPage } from '@/pages/system/dept'
import { DictTypePage } from '@/pages/system/dict'
import { LogininforPage } from '@/pages/system/log/logininfor'
import { OperlogPage } from '@/pages/system/log/operlog'
import { MenuPage } from '@/pages/system/menu'
import { RolePage } from '@/pages/system/role'
import { UserPage } from '@/pages/system/user'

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
