import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import { ThemeProvider } from './ThemeContext_1.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { UndoProvider } from './context/UndoContext.jsx'
import { TourProvider } from './context/TourContext.jsx'
import LandingPage1 from './LandingPage_1.jsx'
import SettingsPanel1 from './SettingsPanel_1.jsx'
import UndoToast from './components/UndoToast.jsx'
import TourOverlay from './components/TourOverlay.jsx'

// AuthProvider and UndoProvider both live here (not inside LandingPage1) so
// SettingsPanel1 and UndoToast — siblings, not children, of the page content —
// can also read sign-in state / push undo entries. See SettingsPanel_1.jsx for
// why Festival Mode needs useAuth(), and UndoContext.jsx for the undo stack.
// BrowserRouter is outermost so any component anywhere in the tree (including
// UndoContext's Cmd+Z back-fallback, wired up in LandingPage_1.jsx) can call
// useNavigate()/useParams() — real URLs are what make the browser's own
// back/forward buttons work, see UndoContext.jsx for how Cmd+Z now defers to them.
createRoot(document.getElementById('root')).render(

    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <UndoProvider>
            <TourProvider>
              <LandingPage1 />
              <SettingsPanel1 />
              <UndoToast />
              <TourOverlay />
            </TourProvider>
          </UndoProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>

)
