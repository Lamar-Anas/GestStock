import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.jsx'
import Secours from './components/Secours.jsx'
import { surveillerErreurs } from './suivi.js'
import { AuthProvider } from './context/AuthContext.jsx'

surveillerErreurs()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Secours>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </Secours>
  </StrictMode>,
)
