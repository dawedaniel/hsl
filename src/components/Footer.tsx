import { Link } from 'react-router-dom'
import { Facebook, Twitter, Instagram, Linkedin, MessageCircle, MapPin, Phone, Mail, type LucideIcon } from 'lucide-react'
import { whatsappLink } from '../lib/whatsapp'
import { useLanguage } from '../context/LanguageContext'

interface FooterLink {
  label: string
  to?: string
  href?: string
  external?: boolean
  icon?: LucideIcon
}

const footerColumns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Assistance',
    links: [
      { label: 'Gérez vos voyages', to: '/dashboard' },
      { label: "Centre d'aide", to: '/support' },
      { label: 'Centre des ressources en matière de sécurité', to: '/safety' }
    ]
  },
  {
    title: 'À découvrir',
    links: [
      { label: 'Hébergements', to: '/properties' },
      { label: 'Destinations', to: '/destinations' },
      { label: 'Tous nos services', to: '/services' },
      { label: 'Programme de fidélité Club', to: '/club' },
      { label: 'Offres de voyage saisonnières', to: '/seasonal-offers' },
      { label: 'Articles de voyage', to: '/articles' },
      { label: 'Assurance voyage', to: '/travel-insurance' },
      { label: 'HomeSweetLoc Business', to: '/business' }
    ]
  },
  {
    title: 'Conditions et paramètres',
    links: [
      { label: 'Charte de confidentialité', to: '/privacy' },
      { label: 'Conditions de service', to: '/terms' },
      { label: "Déclaration d'accessibilité", to: '/accessibility' },
      { label: 'Réclamation partenaires', to: '/partner-disputes' },
      { label: "Charte relative à l'esclavage moderne", to: '/modern-slavery' },
      { label: 'Charte relative aux droits humains', to: '/human-rights' }
    ]
  },
  {
    title: 'Partenaires',
    links: [
      { label: "Accéder à l'extranet", to: '/partner' },
      { label: 'Aide aux partenaires', to: '/partner-help' },
      { label: 'Ajouter mon établissement', to: '/become-host' },
      { label: 'Gestion locative', to: '/property-management' },
      { label: 'Devenir partenaire', to: '/partners' },
      { label: 'Devenir affilié', to: '/affiliates' }
    ]
  },
  {
    title: 'À propos',
    links: [
      { label: 'À propos de HomeSweetLoc', to: '/about' },
      { label: 'Le fonctionnement de notre site', to: '/how-we-work' },
      { label: 'Durabilité', to: '/sustainability' },
      { label: 'Centre de presse', to: '/press' },
      { label: 'Recrutement', to: '/careers' },
      { label: 'Relations avec les investisseurs', to: '/investors' },
      { label: 'Règles relatives aux contenus et signalement', to: '/content-guidelines' }
    ]
  },
  {
    title: 'Contact',
    links: [
      { label: 'Douala, Cameroun', icon: MapPin },
      { label: '+237 655 60 60 73', icon: Phone },
      { label: 'contact@homesweetloc.fr', icon: Mail }
    ]
  }
]

const linkClass = 'text-sm text-gray-400 hover:text-white transition-colors duration-200'
const iconClass = 'text-gray-400 hover:text-primary transition-colors duration-200'

const Footer = () => {
  const currentYear = new Date().getFullYear()
  const { t } = useLanguage()

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] gap-x-8 gap-y-10">
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold mb-4">{column.title}</h3>
              <ul className="space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to} className={linkClass}>
                        {link.label}
                      </Link>
                    ) : link.href ? (
                      <a
                        href={link.href}
                        className={linkClass}
                        {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        {link.label}
                      </a>
                    ) : (
                      <span className="flex items-center gap-2 text-sm text-gray-400">
                        {link.icon && <link.icon className="w-4 h-4 text-primary flex-shrink-0" />}
                        <span className="whitespace-nowrap">{link.label}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <Link to="/" className="flex items-center space-x-2">
              <img src="/images/logo.png" alt="HomeSweetLoc" className="w-8 h-8 object-contain" />
              <span className="text-xl font-bold text-gradient">HomeSweetLoc</span>
            </Link>
            <p className="text-xs text-gray-400 max-w-md">{t('footer.tagline')}</p>
            <p className="text-xs text-gray-400">© {currentYear} HomeSweetLoc. Tous droits réservés.</p>
          </div>

          <div className="flex space-x-4">
            <a
              href={whatsappLink("Bonjour, j'aimerais avoir des informations sur vos hébergements.")}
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
