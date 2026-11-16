import { isRouteErrorResponse, Outlet, useRouteError } from 'react-router'
import { useTheme } from '@/hooks/useTheme'

export function RootLayout() {
  useTheme()
  return <Outlet />
}

export function RootError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? error.statusText || String(error.status)
    : error instanceof Error ? error.message : String(error)

  return (
    <div className="p-0.5">
      <h1>Root Error</h1>
      <p>Something went wrong at the root level.</p>
      <pre>{message}</pre>
    </div>
  )
}
