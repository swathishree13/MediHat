import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import App from './App'
import {I18nProvider} from './i18n'
import {AuthProvider} from './auth/AuthContext'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import './index.css'
const qc = new QueryClient({defaultOptions: {queries: {staleTime: 30_000, retry: 1}}})
createRoot(document.getElementById('root')!).render(<BrowserRouter><I18nProvider><QueryClientProvider client={qc}><AuthProvider><App/></AuthProvider></QueryClientProvider></I18nProvider></BrowserRouter>)
