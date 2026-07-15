import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ThemeProvider } from './ThemeContext_1.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import LandingPage1 from './LandingPage_1.jsx'
import SettingsPanel1 from './SettingsPanel_1.jsx'

// AuthProvider lives here (not inside LandingPage1) so SettingsPanel1 — a sibling,
// not a child, of the page content — can also read sign-in state to decide whether
// Festival Mode should show (welcome page only, see SettingsPanel_1.jsx).
createRoot(document.getElementById('root')).render(

    <ThemeProvider>
      <AuthProvider>
        <LandingPage1 />
        <SettingsPanel1 />
      </AuthProvider>
    </ThemeProvider>

)
