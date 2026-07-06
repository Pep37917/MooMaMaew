import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ThemeProvider } from './ThemeContext_1.jsx'
import LandingPage1 from './LandingPage_1.jsx'
import SettingsPanel1 from './SettingsPanel_1.jsx'

createRoot(document.getElementById('root')).render(
  
    <ThemeProvider>
       <LandingPage1 />
       <SettingsPanel1 />
    </ThemeProvider> 
  
)
