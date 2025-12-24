import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { existsSync, readFileSync } from 'fs'

// Vite plugin to handle figma:asset imports and /imports/ paths
const figmaAssetPlugin = () => {
  return {
    name: 'figma-asset',
    resolveId(id) {
      // Handle /imports/ paths - convert to absolute file path
      if (id.startsWith('/imports/')) {
        const filename = id.replace('/imports/', '')
        const filePath = resolve(process.cwd(), 'imports', filename)
        if (existsSync(filePath)) {
          // Return a virtual module ID that we can handle in load()
          return `\0imports/${filename}`
        }
        // If file doesn't exist, return placeholder
        return `\0virtual:imports/${filename}`
      }
      
      // Handle figma:asset/ paths
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        // Try to find the actual image file
        const possiblePaths = [
          resolve(process.cwd(), 'imports', filename),
          resolve(process.cwd(), 'src', 'assets', filename),
          resolve(process.cwd(), 'public', filename),
        ]
        
        for (const path of possiblePaths) {
          if (existsSync(path)) {
            return `\0figma-asset/${filename}`
          }
        }
        
        // If file doesn't exist, return as virtual module with placeholder
        return `\0virtual:figma-asset/${filename}`
      }
    },
    load(id) {
      // Handle /imports/ actual files - return URL path
      if (id.startsWith('\0imports/')) {
        const filename = id.replace('\0imports/', '')
        const filePath = resolve(process.cwd(), 'imports', filename)
        if (existsSync(filePath)) {
          // Return URL path that will be served by middleware
          return `export default '/imports/${filename}'`
        }
      }
      
      // Handle /imports/ placeholder
      if (id.startsWith('\0virtual:imports/')) {
        const placeholderSvg = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzFhMWExYSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM2NjY2NjYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZTwvdGV4dD48L3N2Zz4='
        return `export default '${placeholderSvg}'`
      }
      
      // Handle figma:asset actual files
      if (id.startsWith('\0figma-asset/')) {
        const filename = id.replace('\0figma-asset/', '')
        const possiblePaths = [
          resolve(process.cwd(), 'imports', filename),
          resolve(process.cwd(), 'src', 'assets', filename),
        ]
        
        for (const path of possiblePaths) {
          if (existsSync(path)) {
            // Check if in imports folder
            if (path.includes('imports')) {
              return `export default '/imports/${filename}'`
            }
          }
        }
      }
      
      // Handle figma:asset placeholder
      if (id.startsWith('\0virtual:figma-asset/')) {
        const placeholderSvg = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzFhMWExYSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM2NjY2NjYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZTwvdGV4dD48L3N2Zz4='
        return `export default '${placeholderSvg}'`
      }
      
      return null
    },
    configureServer(server) {
      // Serve /imports/ files from the imports directory
      server.middlewares.use('/imports', (req, res, next) => {
        const filePath = resolve(process.cwd(), 'imports', req.url.replace(/^\//, ''))
        if (existsSync(filePath)) {
          const fileContent = readFileSync(filePath)
          const ext = filePath.split('.').pop()?.toLowerCase()
          const mimeTypes: Record<string, string> = {
            'png': 'image/png',
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'svg': 'image/svg+xml',
            'gif': 'image/gif',
            'webp': 'image/webp',
          }
          res.setHeader('Content-Type', mimeTypes[ext || ''] || 'application/octet-stream')
          res.end(fileContent)
        } else {
          next()
        }
      })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    figmaAssetPlugin(),
  ],
  server: {
    host: '0.0.0.0', // 외부 접속 허용
    port: 3000,
    strictPort: false,
    proxy: {
      // RPC 프록시 - CORS 문제 해결
      '/api/rpc/ethereum': {
        target: 'https://eth.llamarpc.com',
        changeOrigin: true,
        rewrite: (path) => '',
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            proxyReq.setHeader('Origin', 'https://eth.llamarpc.com');
          });
        },
      },
      '/api/rpc/kaia': {
        target: 'https://public-en.node.kaia.io',
        changeOrigin: true,
        rewrite: (path) => '',
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            proxyReq.setHeader('Origin', 'https://public-en.node.kaia.io');
          });
        },
      },
      '/api/rpc/zora': {
        target: 'https://rpc.zora.energy',
        changeOrigin: true,
        rewrite: (path) => '',
      },
    },
  },
  resolve: {
    alias: {
      '/imports': resolve(process.cwd(), 'imports'),
      '@': resolve(process.cwd(), 'src'),
      '@/lib': resolve(process.cwd(), 'lib'),
      '@/app': resolve(process.cwd(), 'app'),
      '@/components': resolve(process.cwd(), 'src/components'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild',
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-select'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
