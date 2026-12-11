import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Facebook, Twitter, Instagram, Linkedin, MessageCircle, MapPin, Phone, Mail, ChevronDown, CreditCard, Lock, Loader2, type LucideIcon } from 'lucide-react'
import { whatsappLink } from '../lib/whatsapp'
import { apiFetch, ApiError } from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

interface FooterLink {
  label: string
  to?: string
  href?: string
  external?: boolean
  icon?: LucideIcon
  // Texte long sans espace (email) : autorisé à passer à la ligne n'importe où.
  breakAnywhere?: boolean
}

interface FooterColumn {
  id: string
  title: string
  links: FooterLink[]
}

const PHONES = ['+237 655 60 60 73', '+237 620 803 752', '+237 679 275 907']
const EMAIL = 'contact@homesweetloc.com'

const linkClass = 'text-sm text-gray-400 hover:text-white transition-colors duration-200'
const iconClass = 'text-gray-400 hover:text-primary transition-colors duration-200'

type NewsletterStatus = 'idle' | 'loading' | 'success' | 'already' | 'error'

const Footer = () => {
  const currentYear = new Date().getFullYear()
  const { t, language } = useLanguage()
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState<NewsletterStatus>('idle')
  const [newsletterError, setNewsletterError] = useState('')

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setNewsletterStatus('loading')
    try {
      const res = await apiFetch<{ alreadySubscribed: boolean }>('/newsletter/subscribe', {
        method: 'POST',
        body: { email: newsletterEmail, language },
      })
      setNewsletterStatus(res.alreadySubscribed ? 'already' : 'success')
      setNewsletterEmail('')
    } catch (err) {
      setNewsletterStatus('error')
      // Message du serveur pour une adresse refusée ou trop de tentatives ; sinon message générique.
      setNewsletterError(err instanceof ApiError && (err.status === 400 || err.status === 429) ? err.message : t('footer.newsletterError'))
    }
  }
  // Sur mobile, les colonnes sont repliables ; Contact est ouverte par défaut.
  const [openColumns, setOpenColumns] = useState<Set<string>>(() => new Set(['contact']))

  const toggleColumn = (id: string) =>
    setOpenColumns((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const footerColumns: FooterColumn[] = [
    {
      id: 'assistance',
      title: t('footer.colAssistance'),
      links: [
        { label: t('footer.manageTrips'), to: '/dashboard' },
        { label: t('footer.helpCenter'), to: '/support' },
        { label: t('footer.safety'), to: '/safety' },
      ],
    },
    {
      id: 'discover',
      title: t('footer.colDiscover'),
      links: [
        { label: t('footer.properties'), to: '/properties' },
        { label: t('footer.destinations'), to: '/destinations' },
        { label: t('footer.allServices'), to: '/services' },
        { label: t('footer.club'), to: '/club' },
        { label: t('footer.seasonalOffers'), to: '/seasonal-offers' },
        { label: t('footer.articles'), to: '/articles' },
        { label: t('footer.travelInsurance'), to: '/travel-insurance' },
        { label: t('footer.business'), to: '/business' },
      ],
    },
    {
      id: 'terms',
      title: t('footer.colTerms'),
      links: [
        { label: t('footer.privacy'), to: '/privacy' },
        { label: t('footer.terms'), to: '/terms' },
        { label: t('footer.accessibility'), to: '/accessibility' },
        { label: t('footer.partnerDisputes'), to: '/partner-disputes' },
        { label: t('footer.modernSlavery'), to: '/modern-slavery' },
        { label: t('footer.humanRights'), to: '/human-rights' },
      ],
    },
    {
      id: 'partners',
      title: t('footer.colPartners'),
      links: [
        { label: t('footer.extranet'), to: '/partner' },
        { label: t('footer.partnerHelp'), to: '/partner-help' },
        { label: t('footer.addProperty'), to: '/become-host' },
        { label: t('footer.propertyManagement'), to: '/property-management' },
        { label: t('footer.becomePartner'), to: '/partners' },
        { label: t('footer.affiliates'), to: '/affiliates' },
      ],
    },
    {
      id: 'about',
      title: t('footer.colAbout'),
      links: [
        { label: t('footer.aboutUs'), to: '/about' },
        { label: t('footer.howWeWork'), to: '/how-we-work' },
        { label: t('footer.sustainability'), to: '/sustainability' },
        { label: t('footer.press'), to: '/press' },
        { label: t('footer.careers'), to: '/careers' },
        { label: t('footer.investors'), to: '/investors' },
        { label: t('footer.contentGuidelines'), to: '/content-guidelines' },
      ],
    },
    {
      id: 'contact',
      title: t('footer.colContact'),
      links: [
        { label: t('footer.city'), icon: MapPin },
        ...PHONES.map((p) => ({ label: p, icon: Phone, href: `tel:${p.replace(/\s/g, '')}` })),
        { label: EMAIL, icon: Mail, href: `mailto:${EMAIL}`, breakAnywhere: true },
      ],
    },
  ]

  const renderLink = (link: FooterLink) => {
    if (link.to) {
      return (
        <Link to={link.to} className={linkClass}>
          {link.label}
        </Link>
      )
    }
    const content = (
      <>
        {link.icon && <link.icon className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />}
        <span className={link.breakAnywhere ? 'min-w-0 [overflow-wrap:anywhere]' : 'whitespace-nowrap'}>{link.label}</span>
      </>
    )
    if (link.href) {
      return (
        <a
          href={link.href}
          className={`${linkClass} flex items-start gap-2`}
          {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {content}
        </a>
      )
    }
    return <span className="flex items-start gap-2 text-sm text-gray-400">{content}</span>
  }

  return (
    // pb-24 sur mobile : le bas du pied de page n'est pas caché par le bouton WhatsApp flottant.
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 md:pb-12">
        {/* Newsletter */}
        <div className="mb-10 pb-10 border-b border-gray-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-md">
            <h3 className="text-lg font-semibold">{t('footer.newsletterTitle')}</h3>
            <p className="mt-1 text-sm text-gray-400">{t('footer.newsletterText')}</p>
          </div>
          <div className="w-full lg:max-w-md">
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="newsletter-email" className="sr-only">
                {t('footer.newsletterPlaceholder')}
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                autoComplete="email"
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value)
                  if (newsletterStatus !== 'loading') setNewsletterStatus('idle')
                }}
                placeholder={t('footer.newsletterPlaceholder')}
                className="flex-1 min-w-0 rounded-lg bg-gray-800 border border-gray-700 px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 whitespace-nowrap disabled:opacity-70"
              >
                {newsletterStatus === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
                {t('footer.newsletterButton')}
              </button>
            </form>
            <p aria-live="polite" className="mt-2 text-sm min-h-[1.25rem]">
              {newsletterStatus === 'success' && <span className="text-primary">{t('footer.newsletterSuccess')}</span>}
              {newsletterStatus === 'already' && <span className="text-gray-300">{t('footer.newsletterAlready')}</span>}
              {newsletterStatus === 'error' && <span className="text-red-400">{newsletterError}</span>}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] md:gap-x-8 md:gap-y-10 divide-y divide-gray-800 md:divide-y-0">
          {footerColumns.map((column) => {
            const isOpen = openColumns.has(column.id)
            return (
              <div key={column.id} className="py-1 md:py-0">
                <h3 className="text-sm font-semibold">
                  {/* Bouton sur mobile (repli), simple titre à partir de md. */}
                  <button
                    type="button"
                    onClick={() => toggleColumn(column.id)}
                    aria-expanded={isOpen}
                    aria-controls={`footer-col-${column.id}`}
                    className="w-full flex items-center justify-between py-3 text-left md:hidden"
                  >
                    {column.title}
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <span className="hidden md:block mb-4">{column.title}</span>
                </h3>
                <ul id={`footer-col-${column.id}`} className={`space-y-3 pb-4 md:pb-0 ${isOpen ? 'block' : 'hidden'} md:block`}>
                  {column.links.map((link) => (
                    <li key={link.label}>{renderLink(link)}</li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        {/* Moyens de paiement acceptés */}
        <div className="mt-10 pt-8 border-t border-gray-800 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="flex items-center gap-2 text-sm text-gray-400">
            <Lock className="w-4 h-4 text-primary" />
            {t('footer.securePayment')}
          </span>
          <ul className="flex flex-wrap items-center gap-2">
            <li className="rounded-md bg-[#FF7900] px-3 py-1.5 text-xs font-bold text-white">Orange Money</li>
            <li className="rounded-md bg-[#FFCC00] px-3 py-1.5 text-xs font-bold text-gray-900">MTN Mobile Money</li>
            <li className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-bold text-gray-900">
              <CreditCard className="w-4 h-4" />
              {t('footer.bankCard')}
            </li>
          </ul>
        </div>

        <div className="mt-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <Link to="/" className="flex items-center space-x-2">
              <img src="/images/logo.png" alt="HomeSweetLoc" className="w-8 h-8 object-contain" />
              <span className="text-xl font-bold text-gradient">HomeSweetLoc</span>
            </Link>
            <p className="text-xs text-gray-400 max-w-md">{t('footer.tagline')}</p>
            <p className="text-xs text-gray-400">
              © {currentYear} HomeSweetLoc. {t('footer.rights')}
            </p>
          </div>

          <div className="flex space-x-4">
            <a
              href={whatsappLink(t('footer.whatsappMessage'))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="text-gray-400 hover:text-[#25D366] transition-colors duration-200"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
            <a href="#" aria-label="Facebook" className={iconClass}>
              <Facebook className="w-5 h-5" />
            </a>
            <a href="#" aria-label="Twitter" className={iconClass}>
              <Twitter className="w-5 h-5" />
            </a>
            <a href="#" aria-label="Instagram" className={iconClass}>
              <Instagram className="w-5 h-5" />
            </a>
            <a href="#" aria-label="LinkedIn" className={iconClass}>
              <Linkedin className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
