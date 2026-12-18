import { Link } from 'react-router-dom'
import { ArrowRight, Cpu, Wifi, Building2, Car, UtensilsCrossed, Wrench, Scissors, BrickWall } from 'lucide-react'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'
import nitSod1 from '@/assets/programmes/nit-sod-1.jpg'
import nitSod2 from '@/assets/programmes/nit-sod-2.jpg'
import auto1 from '@/assets/programmes/auto-1.jpg'
import fbo1 from '@/assets/programmes/fbo-1.jpg'
import fbo2 from '@/assets/programmes/fbo-2.jpg'

// Real MTC photographs where we have them; programmes without a real photo
// render a clean icon tile instead of stock imagery.
const PROGRAMMES = [
  { id: 'sod', code: 'SOD', icon: Cpu,            color: 'bg-blue-700',  textColor: 'text-blue-700',  img: nitSod2,
    name: 'Software Development',
    levels: ['L3','L4','L5'],
    desc: 'Students design, build and maintain software systems, web applications and digital solutions. Hands-on experience in programming, databases, web development and software engineering practices.',
    subjects: ['Programming Fundamentals','Web Development','Database Management','Software Engineering','Mobile Applications','Project Management'],
  },
  { id: 'nit', code: 'NIT', icon: Wifi,           color: 'bg-teal-700',  textColor: 'text-teal-700',  img: nitSod1,
    name: 'Networking & Internet Technologies',
    levels: ['L3','L4','L5'],
    desc: 'Students learn to design, install, configure and maintain computer networks and internet infrastructure. Covering network architecture, cybersecurity, cloud computing and IT system administration.',
    subjects: ['Network Fundamentals','Routing & Switching','Cybersecurity','Cloud Computing','IT Support','Network Administration'],
  },
  { id: 'bct', code: 'BCT', icon: Building2,      color: 'bg-amber-700', textColor: 'text-amber-700', img: null,
    name: 'Building Construction Technology',
    levels: ['L3','L4','L5'],
    desc: 'Practical and theoretical knowledge in construction methods, architectural drawing, materials science and site management for Rwanda\'s growing construction sector.',
    subjects: ['Construction Technology','Architectural Drawing','Building Materials','Site Management','Quantity Surveying','Structural Analysis'],
  },
  { id: 'aut', code: 'AUT', icon: Car,            color: 'bg-red-700',   textColor: 'text-red-700',   img: auto1,
    name: 'Automobile Technology',
    levels: ['L3','L4','L5'],
    desc: 'Expertise in vehicle mechanics, engine diagnostics, electrical systems and automotive technology through intensive workshop-based practical training.',
    subjects: ['Engine Technology','Automotive Electrical Systems','Vehicle Diagnostics','Transmission Systems','Workshop Practice','Vehicle Maintenance'],
  },
  { id: 'fbo', code: 'FBO', icon: UtensilsCrossed,color: 'bg-green-700', textColor: 'text-green-700', img: fbo1,
    name: 'Food & Beverage Operations',
    levels: ['L3','L4','L5'],
    desc: 'Professional food preparation, hospitality management, service operations and food safety standards for the hospitality and tourism industry.',
    subjects: ['Food Preparation','Hospitality Management','Food Safety & Hygiene','Beverage Service','Restaurant Operations','Customer Service'],
  },
  { id: 'ca',  code: 'CA',  icon: Wrench,         color: 'bg-purple-700',textColor: 'text-purple-700',img: fbo2,
    name: 'Culinary Arts',
    levels: ['L1'],
    desc: 'Foundational training in professional cooking techniques, kitchen operations and food presentation for the hospitality sector.',
    subjects: ['Cooking Techniques','Kitchen Operations','Food Presentation','Nutrition Basics','Hygiene & Safety'],
  },
  { id: 'mas', code: 'MAS', icon: BrickWall,      color: 'bg-stone-700', textColor: 'text-stone-700', img: null,
    name: 'Masonry',
    levels: ['L1'],
    desc: 'Foundational bricklaying, plastering, tiling and construction skills for the construction industry.',
    subjects: ['Bricklaying','Plastering','Tiling','Concrete Work','Safety at Work'],
  },
  { id: 'hd',  code: 'HD',  icon: Scissors,       color: 'bg-pink-700',  textColor: 'text-pink-700',  img: null,
    name: 'Hairdressing',
    levels: ['L1'],
    desc: 'Professional hair care, styling, colouring and salon management for employment or self-employment in the beauty sector.',
    subjects: ['Hair Cutting & Styling','Hair Colouring','Salon Management','Customer Care','Health & Safety'],
  },
]

export default function AcademicsPage() {
  return (
    <div>
      <PublicNav />

      {/* Hero */}
      <section className="bg-navy py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative site-container max-w-2xl">
          <div className="w-12 h-1 bg-gold mb-6" />
          <h1 className="font-display text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">
            Academic Programmes
          </h1>
          <p className="text-white/60 text-lg leading-relaxed">
            Industry-aligned TVET programmes from Level 1 to Level 5, delivering practical
            expertise, professional qualifications and career readiness.
          </p>
        </div>
      </section>

      {/* Quick nav */}
      <div className="bg-cream border-b border-gray-200 py-4 sticky top-16 z-30">
        <div className="site-container flex gap-2 overflow-x-auto pb-1">
          {PROGRAMMES.map(p => (
            <a key={p.id} href={`#${p.id}`}
              className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200
                         text-sm font-medium text-charcoal hover:border-navy hover:text-navy transition-colors">
              <p.icon size={13} className={p.textColor} />
              {p.code}
            </a>
          ))}
        </div>
      </div>

      {/* Programmes */}
      {PROGRAMMES.map((prog, idx) => (
        <section key={prog.id} id={prog.id}
          className={`section ${idx % 2 === 1 ? 'bg-cream' : 'bg-white'}`}>
          <div className="site-container">
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center`}>

              <div className={idx % 2 === 1 ? 'lg:order-2' : ''}>
                <div className={`inline-flex items-center gap-2 ${prog.color} text-white text-xs font-bold uppercase tracking-widest px-3 py-1.5 mb-5`}>
                  <prog.icon size={13} /> {prog.code}
                </div>
                <h2 className="section-title">{prog.name}</h2>
                <p className="body-lg mb-5">{prog.desc}</p>

                <div className="flex items-center gap-2 mb-6">
                  <span className="text-xs font-semibold text-charcoal-muted uppercase tracking-wide">Levels:</span>
                  {prog.levels.map(l => (
                    <span key={l} className={`${prog.color} text-white text-xs font-bold px-2.5 py-1`}>{l}</span>
                  ))}
                </div>

                <div className="mb-7">
                  <div className="text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-3">Key Learning Areas</div>
                  <div className="flex flex-wrap gap-2">
                    {prog.subjects.map(s => (
                      <span key={s} className="text-xs bg-cream border border-gray-200 text-charcoal px-3 py-1.5 font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <Link to="/admissions" className="btn-navy group">
                  Apply for {prog.code}
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              <div className={`aspect-[4/3] overflow-hidden ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                {prog.img ? (
                  <img
                    src={prog.img}
                    alt={prog.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className={`w-full h-full ${prog.color} flex flex-col items-center justify-center gap-4`}>
                    <prog.icon size={64} className="text-white/90" />
                    <span className="text-white/80 text-sm font-semibold uppercase tracking-widest">{prog.code}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* CTA */}
      <section className="section bg-navy">
        <div className="site-container text-center">
          <div className="w-12 h-1 bg-gold mx-auto mb-5" />
          <h2 className="font-display text-3xl lg:text-4xl font-semibold text-white mb-4">
            Ready to Enrol?
          </h2>
          <p className="text-white/60 text-lg mb-8 max-w-xl mx-auto">
            Learn about our admission requirements and start your application today.
          </p>
          <div className="flex gap-4 justify-center">
            <Link to="/admissions" className="btn-gold group">
              Admissions Information <ArrowRight size={15} />
            </Link>
            <Link to="/contact" className="btn-white-outline group">
              Ask a Question <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
