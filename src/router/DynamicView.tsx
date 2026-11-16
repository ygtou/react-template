import { createElement, useMemo } from 'react'
import { useLocation } from 'react-router'
import { resolveView } from '@/router/componentMap'
import { usePermissionStore } from '@/stores/permission'
import { findViewByPath } from '@/utils/menuPath'

export function DynamicView() {
  const { pathname } = useLocation()
  const addRoutes = usePermissionStore(s => s.addRoutes)
  const view = useMemo(() => findViewByPath(addRoutes, pathname), [addRoutes, pathname])
  return createElement(resolveView(view?.component))
}
