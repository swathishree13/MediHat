import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
// The shared .env lives at the monorepo root, two levels above apps/web.
export default defineConfig({root: __dirname, envDir: '../..', plugins:[react()]})
