import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AntdProvider } from '@/components/AntdProvider'
import { router } from './router'
import './styles/styles.css'
import './styles/admin.css'

const rootElement = document.getElementById('app')

if (rootElement && !rootElement.innerHTML) {
  createRoot(rootElement).render(
    <StrictMode>
      <AntdProvider>
        <RouterProvider router={router} />
      </AntdProvider>
    </StrictMode>,
  )
}
