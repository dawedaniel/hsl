import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2 } from 'lucide-react'

const profileSections = [
  { id: 'introduction', label: 'Introduction' },
  { id: 'mission', label: 'Sa mission' },
  { id: 'engagement', label: 'Son engagement' }
]

const CeoProfile = () => (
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
        <aside className="self-start md:sticky md:top-8">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-gray-500">
            Dans ce profil
          </h2>
          <nav aria-label="Sections du profil" className="border-l border-gray-200">
            {profileSections.map((section, index) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className={`block border-l-2 py-2 pl-4 text-sm transition-colors hover:border-primary hover:text-primary ${
                  index === 0 ? 'border-primary font-semibold text-gray-900' : '-ml-px border-transparent text-gray-600'
                }`}
              >
                {section.label}
              </a>
            ))}
          </nav>
        </aside>

        <article className="space-y-12 text-gray-700">
          <section id="introduction" className="scroll-mt-8">
            <h2 className="mb-5 text-2xl font-bold text-gray-900 sm:text-3xl">Introduction</h2>
            <p className="text-lg leading-relaxed">
              Jospeine Dagueba est la CEO de HomeSweetLoc. Elle assure la direction générale de la plateforme et veille à la qualité du service proposé aux voyageurs comme aux hôtes.
            </p>
          </section>

          <section id="mission" className="scroll-mt-8">
            <h2 className="mb-5 text-2xl font-bold text-gray-900 sm:text-3xl">Sa mission</h2>
            <div className="rounded-2xl bg-surface p-6 sm:p-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Briefcase className="h-6 w-6" />
              </div>
              <p className="text-lg leading-relaxed">
                À la tête de HomeSweetLoc, elle assure la direction générale de l’entreprise et contribue au bon fonctionnement de ses activités.
              </p>
            </div>
          </section>

          <section id="engagement" className="scroll-mt-8">
            <h2 className="mb-5 text-2xl font-bold text-gray-900 sm:text-3xl">Son engagement</h2>
            <div className="flex items-start gap-4">
              <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-primary" />
              <p className="text-lg leading-relaxed">
                La qualité du service offert aux voyageurs et aux hôtes est au cœur de son rôle de CEO.
              </p>
            </div>
          </section>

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

export default CeoProfile
