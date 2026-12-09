import { Link } from 'react-router-dom'
import { Home, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin, MessageCircle } from 'lucide-react'
import { whatsappLink } from '../lib/whatsapp'
import { useLanguage } from '../context/LanguageContext'

const Footer = () => {
  const currentYear = new Date().getFullYear()
  const { t } = useLanguage()

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
                <Home className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-gradient">HomeSweetLoc</span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed">
              {t('footer.tagline')}
            </p>
            <div className="flex space-x-4">
              <a
                href={whatsappLink("Bonjour, j'aimerais avoir des informations sur vos hébergements.")}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-[#25D366] transition-colors duration-200"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-primary transition-colors duration-200">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-primary transition-colors duration-200">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-primary transition-colors duration-200">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-primary transition-colors duration-200">
                <Linkedin className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Navigation</h3>
            <ul className="space-y-2">
              <li><Link to="/" className="text-gray-400 hover:text-white transition-colors duration-200">Accueil</Link></li>
              <li><Link to="/properties" className="text-gray-400 hover:text-white transition-colors duration-200">Hébergements</Link></li>
              <li><Link to="/about" className="text-gray-400 hover:text-white transition-colors duration-200">À propos</Link></li>
              <li><Link to="/destinations" className="text-gray-400 hover:text-white transition-colors duration-200">Destinations</Link></li>
              <li><Link to="/contact" className="text-gray-400 hover:text-white transition-colors duration-200">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Services</h3>
            <ul className="space-y-2">
              <li><Link to="/services" className="text-gray-400 hover:text-white transition-colors duration-200">Tous nos services</Link></li>
              <li><Link to="/become-host" className="text-gray-400 hover:text-white transition-colors duration-200">Devenir hôte</Link></li>
              <li><Link to="/support" className="text-gray-400 hover:text-white transition-colors duration-200">Support client</Link></li>
              <li><Link to="/property-management" className="text-gray-400 hover:text-white transition-colors duration-200">Gestion locative</Link></li>
              <li><Link to="/travel-insurance" className="text-gray-400 hover:text-white transition-colors duration-200">Assurance voyage</Link></li>
              <li><Link to="/partners" className="text-gray-400 hover:text-white transition-colors duration-200">Devenir partenaire</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Contact</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <MapPin className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="text-gray-400 text-sm">123 Avenue des Champs-Élysées<br />75008 Douala, Cameroun</span>
              </div>
              <div className="flex items-center space-x-3">
                <Phone className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="text-gray-400 text-sm">+237 655 60 60 73</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="text-gray-400 text-sm">contact@homesweetloc.fr</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-gray-400 text-sm">© {currentYear} HomeSweetLoc. Tous droits réservés.</p>
            <div className="flex space-x-6 text-sm">
              <Link to="/terms" className="text-gray-400 hover:text-white transition-colors duration-200">Mentions légales</Link>
              <Link to="/privacy" className="text-gray-400 hover:text-white transition-colors duration-200">Politique de confidentialité</Link>
              <Link to="/terms" className="text-gray-400 hover:text-white transition-colors duration-200">CGU</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
