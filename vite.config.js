/// <reference types="vitest" />
import { sentryVitePlugin } from '@sentry/vite-plugin'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, loadEnv } from 'vite'

import dispatchFeedPlugin from './scripts/vite/dispatch-feed-plugin'
import pageScriptPlugin from './scripts/vite/PageScriptService'
import prerenderPlugin from './scripts/vite/prerender-plugin'

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')

    // Browsers have no process.env, so REACT_APP_* values are filled in at build time.
    const processEnv = Object.fromEntries(
        Object.entries(env)
            .filter(([key]) => key.startsWith('REACT_APP_'))
            .map(([key, value]) => [`process.env.${key}`, JSON.stringify(value)])
    )

    const plugins = [react(), pageScriptPlugin(), prerenderPlugin(), dispatchFeedPlugin()]

    if (process.env.ANALYZE === 'true') {
        plugins.push(
            visualizer({
                filename: 'build/bundle-stats.html',
                template: 'treemap',
                gzipSize: true,
                brotliSize: true,
                open: false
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
        plugins,
        envPrefix: 'REACT_APP_',
        define: {
            ...processEnv,
            'process.env.NODE_ENV': JSON.stringify(mode)
        },
        server: {
            port: 3000,
            open: true,
            // Stands in for the `/supabase-direct` rewrite in vercel.json, which the dev server doesn't read.
            proxy: {
                '/supabase-direct': {
                    target: 'https://hzudmeptzciqukwlroos.supabase.co',
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/supabase-direct/, '')
                }
            }
        },
        build: {
            outDir: 'build',
            sourcemap: mode === 'production' ? 'hidden' : false,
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
            }
        },
        test: {
            globals: true,
            environment: 'jsdom',
            setupFiles: ['./vitest.setup.js'],
            css: false,
            exclude: ['**/node_modules/**', '**/build/**', '**/.intelligence/**']
        }
    }
})
