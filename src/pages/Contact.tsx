import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  HelpCircle,
  Shield,
  CheckCircle
} from 'lucide-react'
import { whatsappLink } from '../lib/whatsapp'

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    type: 'general'
  })
  const [isSubmitted, setIsSubmitted] = useState(false)

  // Lien tel: à partir d'un numéro affiché ("+237 620 803 752" -> "tel:+237620803752").
  const tel = (num: string) => ({ label: num, href: `tel:${num.replace(/\s/g, '')}` })

  const contactInfo: { icon: typeof Mail; title: string; values: { label: string; href?: string }[]; description: string }[] = [
    {
      icon: Mail,
      title: 'Email',
      values: [{ label: 'contact@homesweetloc.com', href: 'mailto:contact@homesweetloc.com' }],
      description: 'Nous répondons sous 24h'
    },
    {
      icon: Phone,
      title: 'Téléphone',
      values: [tel('+237 655 60 60 73'), tel('+237 620 803 752'), tel('+237 679 275 907')],
      description: 'Lun-Ven 9h-18h'
    },
    {
      icon: MapPin,
      title: 'Adresse',
      values: [{ label: 'Douala' }],
      description: 'Cameroun'
    },
    {
      icon: Clock,
      title: 'Horaires',
      values: [{ label: 'Lun-Ven 9h-18h' }],
      description: 'Support 24h/7j en ligne'
    }
  ]

  const faqItems = [
    {
      question: 'Comment puis-je annuler ma réservation ?',
      answer: 'Vous pouvez annuler votre réservation depuis votre espace personnel. Les conditions d\'annulation dépendent de la politique de l\'hébergement choisi.'
    },
    {
      question: 'Comment devenir hôte sur HomeSweetLoc ?',
      answer: 'Créez un compte, ajoutez votre propriété avec photos et description, fixez vos tarifs et disponibilités. Notre équipe vérifiera votre annonce avant publication.'
    },
    {
      question: 'Que faire en cas de problème pendant mon séjour ?',
      answer: 'Contactez immédiatement notre support client 24h/7j via l\'application ou par téléphone. Nous interviendrons rapidement pour résoudre le problème.'
    },
    {
      question: 'Comment sont vérifiés les hébergements ?',
      answer: 'Tous nos hébergements passent par un processus de vérification incluant contrôle des documents, visite virtuelle ou physique, et validation des équipements annoncés.'
    }
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Simulate form submission
    setTimeout(() => {
      setIsSubmitted(true)
    }, 1000)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md mx-auto text-center p-8"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Message envoyé !</h2>
          <p className="text-gray-600 mb-6">
            Merci pour votre message. Notre équipe vous répondra dans les plus brefs délais.
          </p>
          <button
            onClick={() => setIsSubmitted(false)}
            className="btn-primary"
          >
            Envoyer un autre message
          </button>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Hero Section */}
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Nous sommes là pour vous aider
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 max-w-2xl mx-auto"
          >
            Une question, un problème, ou simplement envie d'échanger ? 
            Notre équipe est à votre disposition pour vous accompagner.
          </motion.p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Envoyez-nous un message</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom complet *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleInputChange}
                      className="input"
                      placeholder="Votre nom"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      className="input"
                      placeholder="votre@email.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de demande
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    className="input"
                  >
                    <option value="general">Question générale</option>
                    <option value="booking">Problème de réservation</option>
                    <option value="host">Devenir hôte</option>
                    <option value="technical">Problème technique</option>
                    <option value="billing">Facturation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sujet *
                  </label>
                  <input
                    type="text"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Résumé de votre demande"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message *
                  </label>
                  <textarea
                    name="message"
                    required
                    rows={6}
                    value={formData.message}
                    onChange={handleInputChange}
                    className="input resize-none"
                    placeholder="Décrivez votre demande en détail..."
                  />
                </div>

                <button type="submit" className="w-full btn-primary flex items-center justify-center space-x-2">
                  <Send className="w-5 h-5" />
                  <span>Envoyer le message</span>
                </button>
              </form>
            </div>
          </motion.div>

          {/* Contact Info & FAQ */}
          <div className="space-y-8">
            {/* Contact Information */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-2xl shadow-xl p-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Nos coordonnées</h2>
              <div className="space-y-6">
                {contactInfo.map((info, index) => (
                  <div key={index} className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                      <info.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{info.title}</h3>
                      {info.values.map((v) =>
                        v.href ? (
                          <a key={v.label} href={v.href} className="block text-primary font-medium hover:underline">
                            {v.label}
                          </a>
                        ) : (
                          <p key={v.label} className="text-primary font-medium">{v.label}</p>
                        )
                      )}
                      <p className="text-sm text-gray-600">{info.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-2xl shadow-xl p-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Actions rapides</h2>
              <div className="space-y-4">
                <a
                  href={whatsappLink("Bonjour, j'ai une question concernant HomeSweetLoc.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-4 p-4 bg-primary/5 rounded-xl hover:bg-primary/10 transition-colors duration-200"
                >
                  <MessageCircle className="w-6 h-6 text-primary" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Discuter sur WhatsApp</h3>
                    <p className="text-sm text-gray-600">Réponse rapide, disponible 24h/7j</p>
                  </div>
                </a>
                <a
                  href="/support"
                  className="flex items-center space-x-4 p-4 bg-secondary/5 rounded-xl hover:bg-secondary/10 transition-colors duration-200"
                >
                  <HelpCircle className="w-6 h-6 text-secondary" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Centre d'aide</h3>
                    <p className="text-sm text-gray-600">FAQ et guides</p>
                  </div>
                </a>
                <a
                  href="#"
                  className="flex items-center space-x-4 p-4 bg-green-50 rounded-xl hover:bg-green-100 transition-colors duration-200"
                >
                  <Shield className="w-6 h-6 text-green-600" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Signaler un problème</h3>
                    <p className="text-sm text-gray-600">Sécurité et confiance</p>
                  </div>
                </a>
              </div>
            </motion.div>
          </div>
        </div>

        {/* FAQ Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mt-20"
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Questions fréquentes
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Trouvez rapidement les réponses aux questions les plus courantes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {faqItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-white rounded-2xl shadow-lg p-6"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  {item.question}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {item.answer}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Contact