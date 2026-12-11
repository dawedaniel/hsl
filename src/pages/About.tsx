import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Heart,
  Shield,
  Star,
  Users,
  Home,
  Award,
  Globe,
  Eye,
  HeartHandshake,
  ArrowRight
} from 'lucide-react'

const About = () => {
  const stats = [
    { icon: Home, value: '10,000+', label: 'Hébergements' },
    { icon: Users, value: '50,000+', label: 'Voyageurs satisfaits' },
    { icon: Globe, value: '500+', label: 'Destinations' },
    { icon: Award, value: '4.8/5', label: 'Note moyenne' }
  ]

  const values = [
    {
      icon: Heart,
      title: 'Passion du voyage',
      description: 'Nous croyons que chaque voyage doit être une expérience mémorable et enrichissante.'
    },
    {
      icon: Shield,
      title: 'Confiance et sécurité',
      description: 'La sécurité de nos utilisateurs est notre priorité absolue, avec des vérifications rigoureuses.'
    },
    {
      icon: Star,
      title: 'Excellence du service',
      description: 'Nous nous engageons à offrir un service client exceptionnel à chaque étape de votre voyage.'
    }
  ]

  // image facultative : sans photo, la carte affiche les initiales.
  const team: { name: string; role: string; image?: string; description: string; profileUrl?: string }[] = [
    {
      name: 'Dawe Daniel',
      role: 'President & Chief Executive Officer',
      description: 'Fondateur et propriétaire de HomeSweetLoc, il dirige la plateforme et sa stratégie, de l\'hébergement au voyage en passant par la gestion locative.'
    },
    {
      name: 'Jospeine Dagueba',
      role: 'CEO',
      image: '/images/team-jospeine-dagueba.jpg',
      profileUrl: '/about/ceo',
      description: 'Elle assure la direction générale de HomeSweetLoc et veille à la qualité du service offert à nos voyageurs et à nos hôtes.'
    },
    {
      name: 'Marie Leroy',
      role: 'Directrice Marketing',
      image: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=300',
      description: 'Spécialiste du marketing digital, Marie développe notre stratégie de croissance et notre présence sur le marché.'
    }
  ]

  const milestones = [
    {
      year: '2020',
      title: 'Création de HomeSweetLoc',
      description: 'Lancement de la plateforme avec 100 hébergements partenaires'
    },
    {
      year: '2021',
      title: 'Expansion européenne',
      description: 'Extension de nos services dans 10 pays européens'
    },
    {
      year: '2022',
      title: '10,000 hébergements',
      description: 'Franchissement du cap des 10,000 propriétés référencées'
    },
    {
      year: '2023',
      title: 'Application mobile',
      description: 'Lancement de notre application mobile iOS et Android'
    },
    {
      year: '2024',
      title: 'IA et personnalisation',
      description: 'Intégration de l\'intelligence artificielle pour des recommandations personnalisées'
    }
  ]

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="hero-pattern py-20 lg:py-32">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold text-gray-900 mb-6"
          >
            Notre mission : rendre le voyage{' '}
            <span className="text-gradient">accessible à tous</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 leading-relaxed"
          >
            Depuis 2020, HomeSweetLoc révolutionne la façon dont vous trouvez et réservez 
            vos hébergements de vacances. Notre plateforme connecte voyageurs et propriétaires 
            dans un écosystème de confiance et de qualité.
          </motion.p>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-8 h-8 text-white" />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</div>
                <div className="text-gray-600">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                Notre histoire
              </h2>
              <div className="space-y-4 text-lg text-gray-600 leading-relaxed">
                <p>
                  HomeSweetLoc est né d'une frustration personnelle : la difficulté de trouver 
                  des hébergements de qualité qui correspondent vraiment à nos attentes et notre budget.
                </p>
                <p>
                  HomeSweetLoc a été fondé par Dawe Daniel, son President & Chief Executive Officer, avec une
                  ambition : offrir un service où la transparence, la qualité et la confiance sont au
                  cœur de chaque séjour.
                </p>
                <p>
                  Aujourd'hui, nous sommes fiers d'avoir créé une communauté de voyageurs et 
                  d'hôtes qui partagent nos valeurs et contribuent à rendre chaque séjour exceptionnel.
                </p>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="relative"
            >
              <img
                src="https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Notre histoire"
                className="rounded-2xl shadow-2xl"
              />
              <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center">
                <Heart className="w-16 h-16 text-white" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Vision & Commitment Section */}
      <section className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="card p-8"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mb-6">
                <Eye className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Notre vision</h2>
              <p className="text-gray-600 leading-relaxed">
                Devenir la référence en Afrique centrale, puis au-delà, pour la location
                immobilière, l'accompagnement touristique et la gestion de propriétés — en
                conciliant exigence locale et standards internationaux de service.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
              className="card p-8"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mb-6">
                <HeartHandshake className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Notre engagement envers vous</h2>
              <p className="text-gray-600 leading-relaxed">
                Chaque client bénéficie d'un accompagnement réactif, de la première prise de
                contact sur WhatsApp jusqu'à la fin de son séjour ou de son contrat de gestion.
                Transparence sur les prix, hébergements vérifiés et support disponible : notre
                priorité est votre tranquillité d'esprit.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Nos valeurs
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-2xl mx-auto"
            >
              Ces principes guident chacune de nos décisions et façonnent l'expérience HomeSweetLoc.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-8 text-center hover:shadow-2xl transition-all duration-300"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <value.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">{value.title}</h3>
                <p className="text-gray-600 leading-relaxed">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Notre équipe
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-2xl mx-auto"
            >
              Rencontrez les personnes passionnées qui travaillent chaque jour pour améliorer votre expérience de voyage.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {team.map((member, index) => {
              const card = (
                <motion.div
                  key={member.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className={`card p-8 text-center hover:shadow-2xl transition-all duration-300 ${
                    member.profileUrl ? 'group hover:-translate-y-1' : ''
                  }`}
                >
                  {member.image ? (
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-36 h-36 rounded-full object-cover mx-auto mb-6 ring-4 ring-primary/10"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-36 h-36 rounded-full bg-primary/10 text-primary text-4xl font-bold flex items-center justify-center mx-auto mb-6"
                    >
                      {member.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{member.name}</h3>
                  <p className="text-primary font-semibold mb-4">{member.role}</p>
                  <p className="text-gray-600 leading-relaxed">{member.description}</p>
                  {member.profileUrl && (
                    <span className="mt-6 inline-flex items-center gap-2 font-semibold text-primary">
                      Découvrir son profil
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  )}
                </motion.div>
              )

              return member.profileUrl ? (
                <Link
                  key={member.name}
                  to={member.profileUrl}
                  aria-label={`Découvrir le profil de ${member.name}`}
                  className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  {card}
                </Link>
              ) : card
            })}
          </div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-20 bg-surface">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Notre parcours
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600"
            >
              Les étapes clés de notre développement depuis notre création.
            </motion.p>
          </div>

          <div className="relative">
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary to-secondary"></div>
            
            {milestones.map((milestone, index) => (
              <motion.div
                key={milestone.year}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="relative flex items-start mb-12 last:mb-0"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold text-sm mr-8 flex-shrink-0">
                  {milestone.year}
                </div>
                <div className="bg-white rounded-2xl p-6 shadow-lg flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{milestone.title}</h3>
                  <p className="text-gray-600">{milestone.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-bg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Rejoignez l'aventure HomeSweetLoc
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Que vous soyez voyageur ou propriétaire, nous vous invitons à faire partie 
              de notre communauté grandissante.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              <a href="/register" className="bg-white text-primary px-8 py-4 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl">
                Devenir membre
              </a>
              <a href="/contact" className="border-2 border-white text-white px-8 py-4 rounded-xl font-semibold hover:bg-white hover:text-primary transition-all duration-200">
                Nous contacter
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

export default About