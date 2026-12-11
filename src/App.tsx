import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import FloatingWhatsApp from './components/FloatingWhatsApp'
import ProtectedRoute from './components/ProtectedRoute'
import RoleRoute from './components/RoleRoute'
import HostRoute from './components/HostRoute'
import Home from './pages/Home'
import Properties from './pages/Properties'
import PropertyDetail from './pages/PropertyDetail'
import Favorites from './pages/Favorites'
import About from './pages/About'
import CeoProfile from './pages/CeoProfile'
import Contact from './pages/Contact'
import Destinations from './pages/Destinations'
import Services from './pages/Services'
import Partners from './pages/Partners'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import HostDashboard from './pages/HostDashboard'
import PartnerDashboard from './pages/PartnerDashboard'
import AdminDashboard from './pages/AdminDashboard'
import BecomeHost from './pages/BecomeHost'
import PropertyManagement from './pages/PropertyManagement'
import TravelInsurance from './pages/TravelInsurance'
import Support from './pages/Support'
import ForgotPassword from './pages/ForgotPassword'
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'
import NewsletterUnsubscribe from './pages/NewsletterUnsubscribe'
import NotFound from './pages/NotFound'
import InfoPage from './pages/InfoPage'
import { infoPages } from './pages/info/infoPages'
import TravelPage from './pages/Travel'
import Club from './pages/Club'
import Compare from './pages/Compare'
import HostOnboarding from './pages/HostOnboarding'
import CompareBar from './components/CompareBar'
import ScrollToTop from './components/ScrollToTop'

function App() {
  return (
    <div className="min-h-screen bg-white">
      <ScrollToTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/property/:id" element={<PropertyDetail />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/about" element={<About />} />
          <Route path="/about/ceo" element={<CeoProfile />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/services" element={<Services />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/host"
            element={
              <HostRoute>
                <HostDashboard />
              </HostRoute>
            }
          />
          <Route
            path="/partner"
            element={
              <RoleRoute roles={['partner', 'admin']}>
                <PartnerDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute roles={['admin']}>
                <AdminDashboard />
              </RoleRoute>
            }
          />
          <Route path="/flights" element={<TravelPage kind="flight" />} />
          <Route path="/car-rentals" element={<TravelPage kind="car" />} />
          <Route path="/airport-taxis" element={<TravelPage kind="taxi" />} />
          <Route path="/attractions" element={<TravelPage kind="attraction" />} />
          <Route path="/club" element={<Club />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/host/onboarding" element={<HostOnboarding />} />
          <Route path="/become-host" element={<BecomeHost />} />
          <Route path="/property-management" element={<PropertyManagement />} />
          <Route path="/travel-insurance" element={<TravelInsurance />} />
          <Route path="/support" element={<Support />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/newsletter/unsubscribe" element={<NewsletterUnsubscribe />} />
          {infoPages.map((page) => (
            <Route key={page.path} path={page.path} element={<InfoPage page={page} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <FloatingWhatsApp />
      <CompareBar />
    </div>
  )
}

export default App
