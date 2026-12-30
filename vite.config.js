import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages cannot send headers, so the policy is a meta tag. It is added to the build
// only: the dev server needs inline scripts for hot reload.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self' https://raw.githubusercontent.com/Jonty/airline-route-data/",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: html => ({
      html,
      tags: [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
    }),
  },
}

export default defineConfig({
  plugins: [react(), csp],
  build: {
    rollupOptions: { input: ['index.html', 'privacy/index.html'] },
    // Fonts stay files: the policy above does not allow data: fonts.
    assetsInlineLimit: 0,
    license: { fileName: 'licenses/dependencies.md' },
  },
})
