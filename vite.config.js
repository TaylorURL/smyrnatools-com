/// <reference types="vitest" />
import { sentryVitePlugin } from '@sentry/vite-plugin'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, loadEnv } from 'vite'

import pageScriptPlugin from './scripts/vite/PageScriptService'
import prerenderPlugin from './scripts/vite/PrerenderService'

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')

    // Browsers have no process.env, so REACT_APP_* values are filled in at build time.
    const processEnv = Object.fromEntries(
        Object.entries(env)
            .filter(([key]) => key.startsWith('REACT_APP_'))
            .map(([key, value]) => [`process.env.${key}`, JSON.stringify(value)])
    )

    const plugins = [react(), pageScriptPlugin(), prerenderPlugin()]

    if (process.env.ANALYZE === 'true') {
        plugins.push(
            visualizer({
                brotliSize: true,
                filename: 'build/bundle-stats.html',
                gzipSize: true,
                open: false,
                template: 'treemap'
            })
        )
    }

    if (mode === 'production' && process.env.SENTRY_AUTH_TOKEN) {
        plugins.push(
            sentryVitePlugin({
                authToken: process.env.SENTRY_AUTH_TOKEN,
                org: process.env.SENTRY_ORG,
                project: process.env.SENTRY_PROJECT,
                release: { name: `smyrnatools@${env.npm_package_version}` },
                sourcemaps: { assets: './build/assets/**' }
            })
        )
    }

    return {
        build: {
            outDir: 'build',
            rollupOptions: {
                output: {
                    // These libraries rarely change, so separate files stay cached across
                    // deploys. Vite preloads them so they all download at once.
                    manualChunks: {
                        react: ['react', 'react-dom', 'react-dom/client', 'scheduler'],
                        router: ['react-router-dom'],
                        sentry: ['@sentry/react'],
                        supabase: ['@supabase/supabase-js']
                    }
                }
            },
            sourcemap: mode === 'production' ? 'hidden' : false
        },
        define: {
            ...processEnv,
            'process.env.NODE_ENV': JSON.stringify(mode)
        },
        envPrefix: 'REACT_APP_',
        plugins,
        server: {
            open: true,
            port: 3000,
            // Stands in for the `/supabase-direct` rewrite in vercel.json, which the dev server doesn't read.
            proxy: {
                '/supabase-direct': {
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/supabase-direct/, ''),
                    target: 'https://hzudmeptzciqukwlroos.supabase.co'
                }
            }
        },
        test: {
            css: false,
            environment: 'jsdom',
            exclude: ['**/node_modules/**', '**/build/**', '**/.intelligence/**'],
            globals: true,
            setupFiles: ['./vitest.setup.js']
        }
    }
})
