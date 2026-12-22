import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import noerd from './vite.js'

/** `npm run test:compiled`: the package as a host with the React Compiler builds it. */
const compiler = process.env.NOERD_REACT_COMPILER === '1'

export default defineConfig({
    plugins: [react({ compiler }), noerd()],
    test: {
        cache: false,
        environment: 'jsdom',
        environmentOptions: { jsdom: { url: 'http://localhost/' } },
        include: ['tests/**/*.test.{ts,tsx}'],
    },
})
