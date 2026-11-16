import { createFileRoute, useRouterState } from '@tanstack/react-router'
import { createElement, useMemo } from 'react'
import { resolveView } from '@/router/componentMap'
import { usePermissionStore } from '@/stores/permission'
import { findViewByPath } from '@/utils/menuPath'

export const Route = createFileRoute('/_auth/$')({
  component: DynamicView,
})

function DynamicView() {
  const pathname = useRouterState({ select: s => s.location.pathname })
  const addRoutes = usePermissionStore(s => s.addRoutes)
  const view = useMemo(() => findViewByPath(addRoutes, pathname), [addRoutes, pathname])
  return createElement(resolveView(view?.component))
}
