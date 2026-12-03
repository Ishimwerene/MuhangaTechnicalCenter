import { ArrowRight, Target, Eye, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'
import { IMG } from '@/assets/images'

function PageHero({ title, subtitle, bg = 'bg-navy' }) {
  return (
    <section className={`${bg} py-20 relative overflow-hidden`}>
      <div className="absolute inset-0 opacity-5"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
      <div className="relative site-container">
        <div className="max-w-2xl">
          <div className="w-12 h-1 bg-gold mb-6" />
          <h1 className="font-display text-4xl lg:text-5xl font-700 text-white leading-tight mb-4">{title}</h1>
          {subtitle && <p className="text-white/60 text-lg leading-relaxed">{subtitle}</p>}
        </div>
      </div>
    </section>
  )
}

function Placeholder({ label, className = '', bg = 'bg-cream' }) {
  return (
    <div className={`flex items-center justify-center ${bg} ${className}`}>
      <span className="text-xs text-gray-400 text-center px-4 leading-relaxed">[ {label} ]</span>
    </div>
  )
}

export default function AboutPage() {
  const leadership = [
    { name: '[Director Name]',  title: 'School Director',     note: 'Confirm name with MTC management', img: IMG.leadership },
    { name: '[DOS Name]',       title: 'Director of Studies', note: 'Confirm name with MTC management', img: IMG.leadership },
    { name: '[Dean Name]',      title: 'Dean of Students',    note: 'Confirm name with MTC management', img: IMG.leadership },
  ]

  return (
    <div>
      <PublicNav />
      <PageHero
        title="About Muhanga Technical Center"
        subtitle="A private boarding technical secondary school dedicated to practical excellence, professional development and community impact in Rwanda."
      />

      {/* History */}
      <section id="history" className="section bg-white">
        <div className="site-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="w-12 h-1 bg-gold mb-5" />
              <h2 className="section-title">Our History & Background</h2>
              <p className="body-lg mb-4">
                Muhanga Technical Center (MTC) is a private boarding Technical Secondary School
                located in Muhanga District, Southern Province, Rwanda.
              </p>
              <p className="body-md mb-4 text-charcoal-muted">
                MTC is accredited by the Rwanda Education Board (NESA) and the Rwanda TVET Board
                (RTB), offering a wide range of practical technical programmes from Level 1 through
                Level 5 across trades including Software Development, Networking, Building
                Construction, Automobile Technology, Food and Beverage Operations, Culinary Arts,
                Masonry and Hairdressing.
              </p>
              <div className="bg-amber-50 border-l-4 border-gold p-4 text-sm text-amber-800 italic">
                Full school history, founder information and founding year will be published here
                after confirmation from MTC management.
              </div>
            </div>
            <div className="aspect-[4/3]">
              <img src={IMG.schoolIntro} alt="MTC campus" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section id="vision" className="section bg-cream">
        <div className="site-container">
          <div className="text-center mb-12">
            <div className="w-12 h-1 bg-gold mx-auto mb-5" />
            <h2 className="section-title mx-auto">Vision, Mission & Values</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Eye, label: 'Vision',
                text: '[To be confirmed by MTC management — vision statement will be published here once approved.]',
              },
              {
                icon: Target, label: 'Mission',
                text: 'To equip students with practical technical skills, professional knowledge and personal values to become responsible contributors to Rwanda\'s economic and social development.',
              },
              {
                icon: Heart, label: 'Core Values',
                text: '[To be confirmed by MTC management — core values will be published here once approved.]',
              },
            ].map(({ icon: Icon, label, text }) => (
              <div key={label} className="bg-white p-7">
                <div className="w-12 h-12 bg-navy flex items-center justify-center mb-5">
                  <Icon size={22} className="text-gold" />
                </div>
                <h3 className="font-display font-600 text-navy text-xl mb-3">{label}</h3>
                <p className="text-sm text-charcoal-muted leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section id="leadership" className="section bg-white">
        <div className="site-container">
          <div className="mb-10">
            <div className="w-12 h-1 bg-gold mb-5" />
            <h2 className="section-title">School Leadership</h2>
            <p className="section-subtitle">
              Leadership names, photographs and biographies will be published after
              confirmation and approval from MTC management.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {leadership.map((l, i) => (
              <div key={i} className="bg-cream overflow-hidden">
                <div className="aspect-[3/2] overflow-hidden">
                  <img
                    src={l.img}
                    alt={l.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-5">
                  <div className="font-display font-600 text-navy text-lg">{l.name}</div>
                  <div className="text-gold text-sm font-semibold mt-0.5">{l.title}</div>
                  <div className="text-xs text-charcoal-muted italic mt-2">{l.note}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Facilities */}
      <section id="facilities" className="section bg-navy">
        <div className="site-container">
          <div className="text-center mb-12">
            <div className="w-12 h-1 bg-gold mx-auto mb-5" />
            <h2 className="font-display text-3xl lg:text-4xl font-600 text-white mb-4">Our Facilities</h2>
            <p className="text-white/60 max-w-xl mx-auto">
              MTC provides modern workshop facilities, computer laboratories, classrooms
              and boarding infrastructure to support quality technical education.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {IMG.facilities.map((src, i) => (
              <div key={i} className="aspect-square overflow-hidden group cursor-pointer">
                <img
                  src={src}
                  alt={`MTC facility ${i + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-sm bg-gold">
        <div className="site-container flex flex-col md:flex-row items-center justify-between gap-5">
          <div>
            <h3 className="font-display font-600 text-white text-2xl">Ready to Join MTC?</h3>
            <p className="text-white/80 text-sm mt-1">Discover our programmes and admission requirements.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/admissions" className="btn-white group">
              Admissions Info <ArrowRight size={15} />
            </Link>
            <Link to="/contact" className="btn-white-outline group">
              Contact Us <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
