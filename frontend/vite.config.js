import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// Serve the keyless /api/live-points function during `vite dev` (other /api routes need Vercel env)
const devLivePoints = {
  name: 'dev-live-points',
  configureServer(server) {
    server.middlewares.use('/api/live-points', async (req, res) => {
      const { default: handler } = await server.ssrLoadModule('/api/live-points.js')
      res.status = (code) => {
        res.statusCode = code
        return res
      }
      res.json = (data) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      }
      try {
        await handler(req, res)
      } catch {
        res.status(500).json({ error: 'live-points failed' })
      }
    })
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devLivePoints],
  base: './',
})
