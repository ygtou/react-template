import { fileURLToPath, URL } from 'node:url'
import babel from '@rolldown/plugin-babel'
import Tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import AutoImport from 'unplugin-auto-import/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.') as unknown as ImportMetaEnv

  return {
    resolve: {
      tsconfigPaths: true,
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    plugins: [
      Tailwindcss(),
      AutoImport({
        imports: [
          'react',
          {
            from: 'react-router',
            imports: ['useNavigate', 'useParams', 'useLocation', 'useSearchParams', 'useLoaderData', 'useMatch', 'useMatches', 'Link', 'Outlet'],
          },
        ],
        include: [
          /\.[tj]sx?(?:\?.*)?$/,
        ],
        dirs: ['./src/stores', './src/utils/**', './src/hooks', './src/components'],
        dts: './src/types/auto-imports.d.ts',
      }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
    server: {
      proxy: {
        [env.VITE_BASE_URL]: {
          target: env.VITE_PROXY_URL,
          changeOrigin: true,
          rewrite: path => path.replace(new RegExp(`^${env.VITE_BASE_URL}`), ''),
        },
      },
    },
    test: {
      environment: 'jsdom',
      passWithNoTests: true,
      setupFiles: ['./tests/setup.ts'],
    },
  }
})
