import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ThemeProvider } from './ThemeContext_1.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { UndoProvider } from './context/UndoContext.jsx'
import LandingPage1 from './LandingPage_1.jsx'
import SettingsPanel1 from './SettingsPanel_1.jsx'
import UndoToast from './components/UndoToast.jsx'

// AuthProvider and UndoProvider both live here (not inside LandingPage1) so
// SettingsPanel1 and UndoToast — siblings, not children, of the page content —
// can also read sign-in state / push undo entries. See SettingsPanel_1.jsx for
// why Festival Mode needs useAuth(), and UndoContext.jsx for the undo stack.
createRoot(document.getElementById('root')).render(

    <ThemeProvider>
      <AuthProvider>
        <UndoProvider>
          <LandingPage1 />
          <SettingsPanel1 />
          <UndoToast />
        </UndoProvider>
      </AuthProvider>
    </ThemeProvider>

)
