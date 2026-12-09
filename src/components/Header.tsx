import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Heart, User, Home, ChevronDown, LogOut, LayoutDashboard, Shield, Briefcase, Plane, CarFront, Car, Ticket, Crown, BedDouble } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { useLanguage } from '../context/LanguageContext'

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { favorites } = useFavorites()
  const { language, setLanguage, t } = useLanguage()

  const navigation = [
    { name: t('nav.home'), href: '/', icon: Home },
    { name: t('nav.about'), href: '/about' },
    {
      name: t('nav.properties'),
      href: '/properties',
      dropdown: [
        { name: 'Tous les hébergements', href: '/properties' },
        { name: 'Villas', href: '/properties?type=villa' },
        { name: 'Appartements', href: '/properties?type=apartment' },
        { name: 'Maisons', href: '/properties?type=house' },
        { name: 'Studios', href: '/properties?type=studio' },
        { name: 'Chalets', href: '/properties?type=chalet' }
      ]
    },
    {
      name: t('nav.services'),
      href: '/services',
      dropdown: [
        { name: 'Tous nos services', href: '/services' },
        { name: 'Devenir hôte', href: '/become-host' },
        { name: 'Inscrire mon établissement', href: '/host/onboarding' },
        { name: 'Gestion locative', href: '/property-management' },
        { name: 'Assurance voyage', href: '/travel-insurance' },
        { name: 'Support client', href: '/support' }
      ]
    },
    {
      name: t('nav.travel'),
      href: '/flights',
      dropdown: [
        { name: 'Vols', href: '/flights' },
        { name: 'Location de voitures', href: '/car-rentals' },
        { name: 'Taxis aéroport', href: '/airport-taxis' },
        { name: 'Attractions et activités', href: '/attractions' },
        { name: 'HomeSweet Club (fidélité)', href: '/club' },
      ]
    },
    { name: t('nav.destinations'), href: '/destinations' },
    { name: t('nav.travelInsurance'), href: '/travel-insurance' },
    { name: t('nav.contact'), href: '/contact' },
  ]

  const isActive = (path: string) => location.pathname === path
  const handleDropdownToggle = (itemName: string) => {
    setActiveDropdown(activeDropdown === itemName ? null : itemName)
  }
  const closeDropdown = () => setActiveDropdown(null)
  const handleLogout = () => {
    logout()
    closeDropdown()
    setIsMenuOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
      <div className="hidden md:block bg-primary text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between">
          <span className="font-semibold tracking-wide">{t('topbar.tagline')}</span>
          <div className="flex items-center space-x-4">
            <span className="italic opacity-90">{t('topbar.slogan')}</span>
            <div className="flex items-center space-x-1 border-l border-white/30 pl-4">
              <button
                onClick={() => setLanguage('fr')}
                className={`font-semibold ${language === 'fr' ? 'text-white' : 'text-white/60 hover:text-white'}`}
              >
                FR
              </button>
              <span className="text-white/40">|</span>
              <button
                onClick={() => setLanguage('en')}
                className={`font-semibold ${language === 'en' ? 'text-white' : 'text-white/60 hover:text-white'}`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex shrink-0 items-center space-x-2" onClick={closeDropdown}>
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
              <Home className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gradient">HomeSweetLoc</span>
          </Link>

          <nav className="hidden 2xl:flex items-center space-x-0 whitespace-nowrap">
            {/* Les liens voyage ont leur propre barre d'onglets ci-dessous. */}
            {navigation.filter((item) => item.href !== '/flights').map((item) => (
              <div key={item.name} className="relative">
                {item.dropdown ? (
                  <div className="relative">
                    <button
                      onClick={() => handleDropdownToggle(item.name)}
                      className={`relative px-1 py-2 text-sm font-medium transition-colors duration-200 flex items-center space-x-1 whitespace-nowrap ${
                        isActive(item.href) || activeDropdown === item.name
                          ? 'text-primary'
                          : 'text-gray-600 hover:text-primary'
                      }`}
                    >
                      <span>{item.name}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          activeDropdown === item.name ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence>
                      {activeDropdown === item.name && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50"
                          onMouseLeave={closeDropdown}
                        >
                          {item.dropdown.map((dropdownItem) => (
                            <Link
                              key={dropdownItem.name}
                              to={dropdownItem.href}
                              onClick={closeDropdown}
                              className="block px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                            >
                              {dropdownItem.name}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <Link
                    to={item.href}
                    onClick={closeDropdown}
                    className={`relative px-1 py-2 text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
                      isActive(item.href) ? 'text-primary' : 'text-gray-600 hover:text-primary'
                    }`}
                  >
                    {item.name}
                    {isActive(item.href) && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                        initial={false}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </Link>
                )}
              </div>
            ))}
          </nav>

          <div className="hidden 2xl:flex items-center space-x-0">
            <div className="flex items-center gap-2">
              <Link
                to="/become-host"
                className="px-2 py-2 text-sm font-semibold text-primary border-2 border-primary rounded-lg hover:bg-primary hover:text-white transition-colors duration-200 whitespace-nowrap"
              >
                {t('nav.listProperty')}
              </Link>
              <Link
                to="/properties"
                className="btn-primary whitespace-nowrap px-3"
              >
                {t('nav.bookNow')}
              </Link>
            </div>
            <Link
              to="/favorites"
              className="p-2 text-gray-600 hover:text-accent transition-colors duration-200 relative"
              title="Favoris"
            >
              <Heart className="w-5 h-5" />
              {favorites.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-accent text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {favorites.length}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative">
                <button
                  onClick={() => handleDropdownToggle('user')}
                  className="flex items-center space-x-2 px-2 py-2 text-gray-700 hover:text-primary transition-colors duration-200 whitespace-nowrap"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-semibold text-primary">
                      {user.firstName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-medium">{user.firstName}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      activeDropdown === 'user' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {activeDropdown === 'user' && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50"
                      onMouseLeave={closeDropdown}
                    >
                      <Link
                        to="/dashboard"
                        onClick={closeDropdown}
                        className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        <span>Tableau de bord</span>
                      </Link>
                      {(user.accountType === 'host' || user.accountType === 'admin') && (
                        <Link
                          to="/host"
                          onClick={closeDropdown}
                          className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                        >
                          <Home className="w-4 h-4" />
                          <span>Espace propriétaire</span>
                        </Link>
                      )}
                      {(user.accountType === 'partner' || user.accountType === 'admin') && (
                        <Link
                          to="/partner"
                          onClick={closeDropdown}
                          className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                        >
                          <Briefcase className="w-4 h-4" />
                          <span>Espace partenaire</span>
                        </Link>
                      )}
                      {user.accountType === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={closeDropdown}
                          className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                        >
                          <Shield className="w-4 h-4" />
                          <span>Administration</span>
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-accent/5 hover:text-accent transition-colors duration-200"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Se déconnecter</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="flex items-center space-x-2 px-2 py-2 text-gray-600 hover:text-primary transition-colors duration-200"
                >
                  <User className="w-5 h-5" />
                  <span>{t('nav.login')}</span>
                </Link>
                <Link to="/register" className="btn-primary px-4">
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="2xl:hidden p-2 text-gray-600 hover:text-primary transition-colors duration-200"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>
      {/* Barre "voyage tout-en-un" : séjours, vols, voitures, activités, taxis. */}
      <div className="hidden md:block border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center gap-1 h-10 overflow-x-auto">
          {[
            { href: '/properties', label: 'Séjours', icon: BedDouble },
            { href: '/flights', label: 'Vols', icon: Plane },
            { href: '/car-rentals', label: 'Voitures', icon: CarFront },
            { href: '/attractions', label: 'Activités', icon: Ticket },
            { href: '/airport-taxis', label: 'Taxis aéroport', icon: Car },
            { href: '/club', label: 'HomeSweet Club', icon: Crown },
          ].map((tab) => (
            <Link
              key={tab.href}
              to={tab.href}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${
                location.pathname === tab.href ? 'bg-primary/10 text-primary font-medium' : 'text-gray-600 hover:text-primary'
              }`}
            >
              <tab.icon className="w-4 h-4" /> {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="2xl:hidden bg-white border-t border-gray-100"
          >
            <div className="px-4 py-4 space-y-2">
              {navigation.map((item) => (
                <div key={item.name}>
                  {item.dropdown ? (
                    <div>
                      <button
                        onClick={() => handleDropdownToggle(item.name)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-base font-medium rounded-lg transition-colors duration-200 ${
                          activeDropdown === item.name
                            ? 'text-primary bg-primary/10'
                            : 'text-gray-600 hover:text-primary hover:bg-gray-50'
                        }`}
                      >
                        <span>{item.name}</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            activeDropdown === item.name ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence>
                        {activeDropdown === item.name && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="ml-4 mt-2 space-y-1"
                          >
                            {item.dropdown.map((dropdownItem) => (
                              <Link
                                key={dropdownItem.name}
                                to={dropdownItem.href}
                                onClick={() => setIsMenuOpen(false)}
                                className="block px-3 py-2 text-sm text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                              >
                                {dropdownItem.name}
                              </Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <Link
                      to={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className={`block px-3 py-2 text-base font-medium rounded-lg transition-colors duration-200 ${
                        isActive(item.href)
                          ? 'text-primary bg-primary/10'
                          : 'text-gray-600 hover:text-primary hover:bg-gray-50'
                      }`}
                    >
                      {item.name}
                    </Link>
                  )}
                </div>
              ))}

              <div className="pt-4 border-t border-gray-100 space-y-2">
                <Link
                  to="/become-host"
                  onClick={() => setIsMenuOpen(false)}
                  className="block text-center px-3 py-2 text-sm font-semibold text-primary border-2 border-primary rounded-lg"
                >
                  {t('nav.listProperty')}
                </Link>
                <Link
                  to="/properties"
                  onClick={() => setIsMenuOpen(false)}
                  className="block btn-primary text-center"
                >
                  {t('nav.bookNow')}
                </Link>
                <Link
                  to="/favorites"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <span className="text-gray-600">Favoris</span>
                  <div className="flex items-center space-x-2">
                    <Heart className="w-5 h-5 text-accent" />
                    <span className="bg-accent text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {favorites.length}
                    </span>
                  </div>
                </Link>

                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                    >
                      Tableau de bord ({user.firstName})
                    </Link>
                    {(user.accountType === 'host' || user.accountType === 'admin') && (
                      <Link
                        to="/host"
                        onClick={() => setIsMenuOpen(false)}
                        className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                      >
                        Espace propriétaire
                      </Link>
                    )}
                    {(user.accountType === 'partner' || user.accountType === 'admin') && (
                      <Link
                        to="/partner"
                        onClick={() => setIsMenuOpen(false)}
                        className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                      >
                        Espace partenaire
                      </Link>
                    )}
                    {user.accountType === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setIsMenuOpen(false)}
                        className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                      >
                        Administration
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-3 py-2 text-base font-medium text-accent hover:bg-gray-50 rounded-lg transition-colors duration-200"
                    >
                      Se déconnecter
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                    >
                      {t('nav.login')}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setIsMenuOpen(false)}
                      className="block btn-primary text-center"
                    >
                      {t('nav.register')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {activeDropdown && (
        <div className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm" onClick={closeDropdown} />
      )}
    </header>
  )
}

export default Header
