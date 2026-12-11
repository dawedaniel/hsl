import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { InfoPageData } from './info/infoPages'

const InfoPage = ({ page }: { page: InfoPageData }) => {
  return (
    <div className="min-h-screen bg-surface py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
        >
          {page.title}
        </motion.h1>
        <p className="text-gray-600 text-lg mb-10">{page.intro}</p>

        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-8">
          {page.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-bold text-gray-900 mb-2">{section.title}</h2>
              <p className="text-gray-600 leading-relaxed">{section.content}</p>
              {section.bullets && (
                <ul className="mt-3 space-y-2 list-disc pl-5 text-gray-600">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {page.actions && page.actions.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3">
            {page.actions.map((action, i) => (
              <Link
                key={action.to + action.label}
                to={action.to}
                className={
                  i === 0
                    ? 'btn-primary'
                    : 'px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:border-primary hover:text-primary transition-colors'
                }
              >
                {action.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default InfoPage
