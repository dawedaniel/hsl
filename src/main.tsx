import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { AuthProvider } from './context/AuthContext'
import { FavoritesProvider } from './context/FavoritesContext'
import { BookingsProvider } from './context/BookingsContext'
import { LanguageProvider } from './context/LanguageContext'
import { CompareProvider } from './context/CompareContext'
import { initSiteTranslation, patchDomForTranslation } from './lib/siteTranslate'

patchDomForTranslation()
initSiteTranslation()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <BookingsProvider>
            <FavoritesProvider>
              <CompareProvider>
                <App />
              </CompareProvider>
            </FavoritesProvider>
          </BookingsProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
