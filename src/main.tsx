import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.tsx'
import { capturarInstallPrompt } from './utils/installPromptStore'
import './styles/variables.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'

capturarInstallPrompt()
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
