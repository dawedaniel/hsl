import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Heart, User, Home, ChevronDown, LogOut, LayoutDashboard, Shield, Briefcase, Plane, CarFront, Car, Ticket, Crown, BedDouble } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { useLanguage } from '../context/LanguageContext'
import LanguageSwitcher from './LanguageSwitcher'

interface NavLinkItem {
  id: string
  name: string
  href: string
}

interface NavItem extends NavLinkItem {
  dropdown?: NavLinkItem[]
}

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  // Vrai quand le menu ouvert l'a été par survol de la souris : le clic qui suit ne doit pas le refermer.
  const openedByHover = useRef(false)
  const headerRef = useRef<HTMLElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { favorites } = useFavorites()
  const { t } = useLanguage()

  const propertiesMenu: NavItem = {
    id: 'properties',
    name: t('nav.properties'),
    href: '/properties',
    dropdown: [
      { id: 'all', name: t('header.allProperties'), href: '/properties' },
      { id: 'villa', name: t('header.villas'), href: '/properties?type=villa' },
      { id: 'apartment', name: t('header.apartments'), href: '/properties?type=apartment' },
      { id: 'house', name: t('header.houses'), href: '/properties?type=house' },
      { id: 'studio', name: t('header.studios'), href: '/properties?type=studio' },
      { id: 'chalet', name: t('header.chalets'), href: '/properties?type=chalet' },
    ],
  }
  const servicesMenu: NavItem = {
    id: 'services',
    name: t('nav.services'),
    href: '/services',
    dropdown: [
      { id: 'all', name: t('header.allServices'), href: '/services' },
      { id: 'become-host', name: t('header.becomeHost'), href: '/become-host' },
      { id: 'onboarding', name: t('header.registerEstablishment'), href: '/host/onboarding' },
      { id: 'management', name: t('header.propertyManagement'), href: '/property-management' },
      { id: 'insurance', name: t('header.travelInsurance'), href: '/travel-insurance' },
      { id: 'support', name: t('header.support'), href: '/support' },
    ],
  }
  const travelMenu: NavItem = {
    id: 'travel',
    name: t('nav.travel'),
    href: '/flights',
    dropdown: [
      { id: 'flights', name: t('header.flights'), href: '/flights' },
      { id: 'cars', name: t('header.carRentals'), href: '/car-rentals' },
      { id: 'taxis', name: t('header.airportTaxis'), href: '/airport-taxis' },
      { id: 'attractions', name: t('header.attractions'), href: '/attractions' },
      { id: 'club', name: t('header.club'), href: '/club' },
    ],
  }
  const destinationsLink: NavItem = { id: 'destinations', name: t('nav.destinations'), href: '/destinations' }
  const aboutLink: NavItem = { id: 'about', name: t('nav.about'), href: '/about' }
  const contactLink: NavItem = { id: 'contact', name: t('nav.contact'), href: '/contact' }

  // Barre principale (ordinateur) : volontairement courte pour tenir dès 1280 px.
  // L'accueil passe par le logo, les voyages par la barre d'onglets, l'assurance par « Services ».
  const desktopNavigation: NavItem[] = [
    propertiesMenu,
    servicesMenu,
    destinationsLink,
    { id: 'more', name: t('header.more'), href: '/about', dropdown: [aboutLink, contactLink] },
  ]

  const mobileNavigation: NavItem[] = [
    { id: 'home', name: t('nav.home'), href: '/' },
    propertiesMenu,
    servicesMenu,
    travelMenu,
    destinationsLink,
    aboutLink,
    contactLink,
  ]

  const travelTabs = [
    { href: '/properties', label: t('header.tabStays'), icon: BedDouble },
    { href: '/flights', label: t('header.tabFlights'), icon: Plane },
    { href: '/car-rentals', label: t('header.tabCars'), icon: CarFront },
    { href: '/attractions', label: t('header.tabActivities'), icon: Ticket },
    { href: '/airport-taxis', label: t('header.tabTaxis'), icon: Car },
    { href: '/club', label: t('header.tabClub'), icon: Crown },
  ]

  const isActive = (path: string) => location.pathname === path
  const isSectionActive = (item: NavItem) =>
    isActive(item.href) || !!item.dropdown?.some((d) => isActive(d.href.split('?')[0]))

  const closeDropdown = () => {
    openedByHover.current = false
    setActiveDropdown(null)
  }

  const handleDropdownClick = (id: string) => {
    if (openedByHover.current && activeDropdown === id) {
      openedByHover.current = false
      return
    }
    openedByHover.current = false
    setActiveDropdown(activeDropdown === id ? null : id)
  }

  // Survol à la souris uniquement : sur écran tactile, le tap déclenche le clic.
  const hoverHandlers = (id: string) => ({
    onPointerEnter: (e: ReactPointerEvent) => {
      if (e.pointerType !== 'mouse') return
      openedByHover.current = true
      setActiveDropdown(id)
    },
    onPointerLeave: (e: ReactPointerEvent) => {
      if (e.pointerType !== 'mouse') return
      closeDropdown()
    },
  })

  const handleLogout = () => {
    logout()
    closeDropdown()
    setIsMenuOpen(false)
    navigate('/')
  }

  // Ferme menus et menu mobile à chaque changement de page (y compris bouton retour).
  useEffect(() => {
    setIsMenuOpen(false)
    closeDropdown()
  }, [location.pathname, location.search])

  // Clic en dehors du header ou touche Échap : ferme le menu déroulant ouvert.
  useEffect(() => {
    if (!activeDropdown) return
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) closeDropdown()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDropdown()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [activeDropdown])

  const dropdownPanel = (
    id: string,
    align: 'left' | 'right',
    width: string,
    children: ReactNode,
  ) => (
    <AnimatePresence>
      {activeDropdown === id && (
        // pt-2 (et non mt-2) : la souris passe du bouton au panneau sans quitter la zone survolée.
        <div className={`absolute top-full ${align === 'left' ? 'left-0' : 'right-0'} pt-2 z-50`}>
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className={`${width} bg-white rounded-xl shadow-xl border border-gray-100 py-2`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )

  const userMenuLinks = user
    ? [
        { href: '/dashboard', label: t('header.dashboard'), icon: LayoutDashboard, show: true },
        { href: '/host', label: t('header.hostSpace'), icon: Home, show: user.accountType === 'host' || user.accountType === 'admin' },
        { href: '/partner', label: t('header.partnerSpace'), icon: Briefcase, show: user.accountType === 'partner' || user.accountType === 'admin' },
        { href: '/admin', label: t('header.admin'), icon: Shield, show: user.accountType === 'admin' },
      ].filter((l) => l.show)
    : []

  return (
    <header ref={headerRef} className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-4">
          <Link to="/" className="flex shrink-0 items-center space-x-2">
            <img src="/images/logo.png" alt="HomeSweetLoc" className="w-10 h-10 object-contain" />
            <span className="text-2xl font-bold text-gradient">HomeSweetLoc</span>
          </Link>

          <nav className="hidden xl:flex items-center gap-1 whitespace-nowrap">
            {desktopNavigation.map((item) => (
              <div key={item.id} className="relative" {...(item.dropdown ? hoverHandlers(item.id) : {})}>
                {item.dropdown ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDropdownClick(item.id)}
                      aria-haspopup="menu"
                      aria-expanded={activeDropdown === item.id}
                      className={`px-3 py-2 text-sm font-medium transition-colors duration-200 flex items-center gap-1 ${
                        isSectionActive(item) || activeDropdown === item.id ? 'text-primary' : 'text-gray-600 hover:text-primary'
                      }`}
                    >
                      <span>{item.name}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${activeDropdown === item.id ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {dropdownPanel(
                      item.id,
                      'left',
                      'w-64',
                      item.dropdown.map((dropdownItem) => (
                        <Link
                          key={dropdownItem.id}
                          to={dropdownItem.href}
                          onClick={closeDropdown}
                          className="block px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                        >
                          {dropdownItem.name}
                        </Link>
                      )),
                    )}
                  </>
                ) : (
                  <Link
                    to={item.href}
                    className={`relative block px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                      isActive(item.href) ? 'text-primary' : 'text-gray-600 hover:text-primary'
                    }`}
                  >
                    {item.name}
                    {isActive(item.href) && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute bottom-0 left-3 right-3 h-0.5 bg-primary rounded-full"
                        initial={false}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </Link>
                )}
              </div>
            ))}
          </nav>

          <div className="hidden xl:flex items-center gap-1 whitespace-nowrap">
            <Link
              to="/become-host"
              className="px-3 py-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors duration-200"
            >
              {t('nav.listProperty')}
            </Link>
            <Link
              to="/favorites"
              className="p-2 text-gray-600 hover:text-accent transition-colors duration-200 relative"
              title={t('header.favorites')}
              aria-label={t('header.favorites')}
            >
              <Heart className="w-5 h-5" />
              {favorites.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-accent text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {favorites.length}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative" {...hoverHandlers('user')}>
                <button
                  type="button"
                  onClick={() => handleDropdownClick('user')}
                  aria-haspopup="menu"
                  aria-expanded={activeDropdown === 'user'}
                  className="flex items-center gap-2 px-2 py-2 text-gray-700 hover:text-primary transition-colors duration-200"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-semibold text-primary">{user.firstName.charAt(0).toUpperCase()}</span>
                  </div>
                  <span className="font-medium">{user.firstName}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${activeDropdown === 'user' ? 'rotate-180' : ''}`}
                  />
                </button>
                {dropdownPanel(
                  'user',
                  'right',
                  'w-56',
                  <>
                    {userMenuLinks.map((l) => (
                      <Link
                        key={l.href}
                        to={l.href}
                        onClick={closeDropdown}
                        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors duration-200"
                      >
                        <l.icon className="w-4 h-4" />
                        <span>{l.label}</span>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-accent/5 hover:text-accent transition-colors duration-200"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('header.logout')}</span>
                    </button>
                  </>,
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="flex items-center gap-2 px-2 py-2 text-sm font-medium text-gray-600 hover:text-primary transition-colors duration-200"
                >
                  <User className="w-5 h-5" />
                  <span>{t('nav.login')}</span>
                </Link>
                {/* Seul bouton plein du header : l'action principale pour un visiteur non connecté. */}
                <Link to="/register" className="btn-primary px-4 ml-1">
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 xl:ml-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? t('header.closeMenu') : t('header.openMenu')}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
              className="xl:hidden p-2 text-gray-600 hover:text-primary transition-colors duration-200"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Barre "voyage tout-en-un" : séjours, vols, voitures, activités, taxis. */}
      <div className="hidden md:block border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center gap-1 h-10 overflow-x-auto">
          {travelTabs.map((tab) => (
            <Link
              key={tab.href}
              to={tab.href}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${
                isActive(tab.href) ? 'bg-primary/10 text-primary font-medium' : 'text-gray-600 hover:text-primary'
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
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="xl:hidden bg-white border-t border-gray-100 max-h-[calc(100vh-4rem)] overflow-y-auto"
            onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setIsMenuOpen(false) }}
          >
            <div className="px-4 py-4 space-y-2">
              {mobileNavigation.map((item) => (
                <div key={item.id}>
                  {item.dropdown ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => handleDropdownClick(item.id)}
                        aria-expanded={activeDropdown === item.id}
                        className={`w-full flex items-center justify-between px-3 py-2 text-base font-medium rounded-lg transition-colors duration-200 ${
                          activeDropdown === item.id ? 'text-primary bg-primary/10' : 'text-gray-600 hover:text-primary hover:bg-gray-50'
                        }`}
                      >
                        <span>{item.name}</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${activeDropdown === item.id ? 'rotate-180' : ''}`}
                        />
                      </button>
                      <AnimatePresence>
                        {activeDropdown === item.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="ml-4 mt-2 space-y-1"
                          >
                            {item.dropdown.map((dropdownItem) => (
                              <Link
                                key={dropdownItem.id}
                                to={dropdownItem.href}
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
                      className={`block px-3 py-2 text-base font-medium rounded-lg transition-colors duration-200 ${
                        isActive(item.href) ? 'text-primary bg-primary/10' : 'text-gray-600 hover:text-primary hover:bg-gray-50'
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
                  className="block px-3 py-2 text-base font-semibold text-primary hover:bg-gray-50 rounded-lg"
                >
                  {t('nav.listProperty')}
                </Link>
                <Link to="/favorites" className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50">
                  <span className="text-gray-600">{t('header.favorites')}</span>
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-accent" />
                    <span className="bg-accent text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {favorites.length}
                    </span>
                  </div>
                </Link>

                {user ? (
                  <>
                    {userMenuLinks.map((l) => (
                      <Link
                        key={l.href}
                        to={l.href}
                        className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                      >
                        {l.href === '/dashboard' ? `${l.label} (${user.firstName})` : l.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full text-left px-3 py-2 text-base font-medium text-accent hover:bg-gray-50 rounded-lg transition-colors duration-200"
                    >
                      {t('header.logout')}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary hover:bg-gray-50 rounded-lg transition-colors duration-200"
                    >
                      {t('nav.login')}
                    </Link>
                    <Link to="/register" className="block btn-primary text-center">
                      {t('nav.register')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export default Header
