import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Search } from 'lucide-react'

const NotFound = () => {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto text-center"
      >
        <div className="text-7xl font-bold text-gradient mb-4">404</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Cette page n'existe pas</h1>
        <p className="text-gray-600 mb-8">
          Le lien que vous avez suivi est peut-être incorrect, ou la page a été déplacée.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
          <Link to="/" className="btn-primary flex items-center space-x-2">
            <Home className="w-5 h-5" />
            <span>Retour à l'accueil</span>
          </Link>
          <Link to="/properties" className="btn-outline flex items-center space-x-2">
            <Search className="w-5 h-5" />
            <span>Voir les hébergements</span>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

export default NotFound
