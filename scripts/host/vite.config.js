import { defineConfig } from 'vite'
import noerd from '@noerd/react/vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    plugins: [react(), tailwindcss(), noerd()],
    build: { rollupOptions: { input: 'app.js', output: { entryFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } } },
})
