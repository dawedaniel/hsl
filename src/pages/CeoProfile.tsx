import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, BedDouble, KeyRound, Plane, Search } from 'lucide-react'
import { usePageMeta } from '../lib/usePageMeta'

// Section en cours de lecture, pour surligner le bon lien de « Dans ce profil ».
// Active = la dernière section dont le haut a dépassé la ligne de lecture
// (un peu sous le header collant). En bas de page, la dernière section.
const READING_LINE = 200

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  const key = ids.join(',')

  useEffect(() => {
    const sectionIds = key.split(',')
    let frame = 0
    const update = () => {
      frame = 0
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let current = sectionIds[0]
      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= READING_LINE) current = id
      }
      setActive(atBottom ? sectionIds[sectionIds.length - 1] : current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [key])

  return active
}

// Les trois métiers de HomeSweetLoc, présentés dans « Sa mission ».
const missionPillars = [
  {
    icon: BedDouble,
    title: 'Des séjours adaptés à chacun',
    text: 'Appartements, villas et bungalows en location de courte durée pour les séjours touristiques ou professionnels, et en longue durée pour les expatriés, les professionnels en mission et les familles qui s’installent.',
  },
  {
    icon: KeyRound,
    title: 'Une gestion locative clé en main',
    text: 'Pour les propriétaires : calendrier, communication avec les voyageurs, entretien et optimisation des revenus, afin que chaque bien soit rentable sans contrainte.',
  },
  {
    icon: Plane,
    title: 'Un voyage pris en charge de bout en bout',
    text: 'Conciergerie, transferts aéroport, hôtels partenaires, excursions et activités, assurance voyage : tout ce qui entoure le séjour, réuni au même endroit.',
  },
]

// Ses engagements envers les voyageurs, les hôtes et le Cameroun.
const commitments = [
  {
    title: 'La confiance avant tout',
    text: 'Des hébergements vérifiés, des informations claires et des paiements sécurisés par Orange Money, MTN Mobile Money ou carte bancaire.',
  },
  {
    title: 'Une écoute à chaque étape',
    text: 'Une assistance dédiée avant et pendant le voyage, joignable par téléphone, par email et sur WhatsApp, pour que chaque question trouve rapidement sa réponse.',
  },
  {
    title: 'Un partenariat durable avec les hôtes',
    text: 'Accompagner les propriétaires dans la mise en valeur de leur bien et la croissance de leurs revenus, dans une relation de confiance sur le long terme.',
  },
  {
    title: 'Faire rayonner le Cameroun',
    text: 'Faire découvrir la richesse des destinations camerounaises, de Douala à Kribi en passant par Limbé, tout en accompagnant aussi les voyageurs vers l’international.',
  },
]

const profileSections = [
  { id: 'introduction', label: 'Introduction' },
  { id: 'mission', label: 'Sa mission' },
  { id: 'engagement', label: 'Son engagement' }
]

const CeoProfile = () => {
  usePageMeta(
    "Jospeine Dagueba, CEO de HomeSweetLoc",
    "Découvrez Jospeine Dagueba, CEO de HomeSweetLoc : sa mission et ses engagements pour l’hébergement, la gestion locative et le voyage au Cameroun."
  )
  const activeSection = useActiveSection(profileSections.map((s) => s.id))

  return (
  <div className="min-h-screen">
    <section className="hero-pattern py-16 sm:py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <Link
            to="/about"
            className="mb-10 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à notre équipe
          </Link>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary shadow-sm">
            <Briefcase className="h-4 w-4" />
            Rencontre avec notre CEO
          </div>
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Jospeine Dagueba
          </h1>
          <p className="mb-7 text-lg font-medium text-gray-600 sm:text-xl">
            Directrice générale de HomeSweetLoc
          </p>
          <p className="max-w-xl border-l-4 border-primary pl-5 text-lg leading-relaxed text-gray-700">
            Elle assure la direction générale de HomeSweetLoc et veille à la qualité du service offert à nos voyageurs et à nos hôtes.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-primary/20 to-secondary/20 blur-2xl" />
          <img
            src="/images/ceo-jospeine-dagueba.jpg"
            alt="Jospeine Dagueba, CEO de HomeSweetLoc"
            width={1200}
            height={1600}
            className="relative aspect-[3/4] w-full rounded-3xl border-4 border-white object-cover shadow-2xl"
          />
          <div className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-lg">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Jospeine Dagueba
          </div>
        </div>
      </div>
    </section>

    <section className="py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 md:grid-cols-[220px_minmax(0,1fr)] lg:gap-20 lg:px-8">
        <aside className="self-start md:sticky md:top-36">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-gray-500">
            Dans ce profil
          </h2>
          <nav aria-label="Sections du profil" className="border-l border-gray-200">
            {profileSections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={activeSection === section.id ? 'location' : undefined}
                className={`block border-l-2 py-2 pl-4 text-sm transition-colors hover:border-primary hover:text-primary ${
                  activeSection === section.id ? 'border-primary font-semibold text-gray-900' : '-ml-px border-transparent text-gray-600'
                }`}
              >
                {section.label}
              </a>
            ))}
          </nav>
        </aside>

        <article className="space-y-12 text-gray-700">
          <section id="introduction" className="scroll-mt-36">
            <h2 className="mb-5 text-2xl font-bold text-gray-900 sm:text-3xl">Introduction</h2>
            <div className="space-y-4 text-lg leading-relaxed">
              <p>
                Jospeine Dagueba est la CEO de HomeSweetLoc, la plateforme qui réunit l’hébergement, la gestion locative et
                les services de voyage au Cameroun et à l’international. Depuis Douala, elle assure la direction générale de
                l’entreprise et coordonne l’ensemble de ses activités.
              </p>
              <p>
                Sa conviction : un séjour réussi ne se limite pas à un logement. Il commence dès la réservation, se poursuit
                à l’arrivée à l’aéroport et se prolonge jusqu’au retour. C’est cette vision d’un accompagnement complet
                qu’elle porte au quotidien, aux côtés des équipes, des hôtes et des partenaires de HomeSweetLoc.
              </p>
            </div>
          </section>

          <section id="mission" className="scroll-mt-36">
            <h2 className="mb-5 text-2xl font-bold text-gray-900 sm:text-3xl">Sa mission</h2>
            <p className="mb-6 text-lg leading-relaxed">
              Sa mission est de faire de HomeSweetLoc la référence de confiance pour se loger et voyager au Cameroun, en
              offrant à chacun, voyageur comme propriétaire, un service simple, fiable et de qualité. Elle s’appuie pour
              cela sur les trois métiers de l’entreprise :
            </p>
            <div className="space-y-4">
              {missionPillars.map((pillar) => (
                <div key={pillar.title} className="flex gap-5 rounded-2xl bg-surface p-6 sm:p-7">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <pillar.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="mb-1.5 text-lg font-bold text-gray-900">{pillar.title}</h3>
                    <p className="leading-relaxed">{pillar.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section id="engagement" className="scroll-mt-36">
            <h2 className="mb-5 text-2xl font-bold text-gray-900 sm:text-3xl">Son engagement</h2>
            <p className="mb-6 text-lg leading-relaxed">
              Au cœur de son rôle de CEO, un engagement : que chaque voyageur et chaque hôte puisse compter sur HomeSweetLoc.
            </p>
            <ul className="space-y-5">
              {commitments.map((item) => (
                <li key={item.title} className="flex items-start gap-4">
                  <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-primary" />
                  <p className="text-lg leading-relaxed">
                    <span className="font-semibold text-gray-900">{item.title}.</span> {item.text}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Appel à l'action : le visiteur convaincu peut agir tout de suite. */}
          <div className="rounded-3xl bg-gradient-to-br from-primary/10 to-secondary/10 p-6 sm:p-8">
            <h2 className="mb-2 text-xl font-bold text-gray-900 sm:text-2xl">Vivez l’expérience HomeSweetLoc</h2>
            <p className="mb-6 leading-relaxed">
              Que vous prépariez un séjour ou que vous souhaitiez confier votre bien, nos équipes vous accompagnent.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/properties"
                className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3"
              >
                <Search className="h-5 w-5" />
                Réserver un séjour
              </Link>
              <Link
                to="/property-management"
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary px-6 py-3 font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
              >
                <KeyRound className="h-5 w-5" />
                Confier mon bien
              </Link>
            </div>
          </div>

          <Link
            to="/about"
            className="inline-flex items-center gap-2 font-semibold text-primary transition-all hover:gap-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            Retour à notre équipe
            <ArrowRight className="h-4 w-4" />
          </Link>
        </article>
      </div>
    </section>
  </div>
  )
}

export default CeoProfile
