import { Link } from 'react-router-dom'
import { ArrowRight, Trophy, Music, Dumbbell, Lightbulb, Users } from 'lucide-react'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'
import nitSod1 from '@/assets/programmes/nit-sod-1.jpg'
import nitSod3 from '@/assets/programmes/nit-sod-3.jpg'
import galleryAuto1 from '@/assets/programmes/gallery-auto-1.jpg'
import galleryAuto3 from '@/assets/programmes/gallery-auto-3.jpg'
import galleryFood1 from '@/assets/programmes/gallery-food-1.jpg'
import galleryFood2 from '@/assets/programmes/gallery-food-2.jpg'
import galleryCampus from '@/assets/programmes/gallery-campus.jpg'

// Real MTC photographs only — no placeholder imagery on the public site
const MOSAIC = [nitSod1, galleryAuto1, galleryFood1, galleryCampus]

const LIFE_SECTIONS = [
  {
    id: 'clubs', icon: Lightbulb, title: 'Clubs & Activities', img: nitSod3,
    desc: 'Students participate in a range of extracurricular clubs and activities that complement their technical studies, including coding clubs, innovation circles, environmental clubs and student councils.',
    items: ['Coding & Tech Club', 'Innovation & Entrepreneurship', 'Environmental Club', 'Student Council', 'Peer Mentoring', 'Community Service'],
  },
  {
    id: 'sports', icon: Dumbbell, title: 'Sports & Physical Education', img: galleryCampus,
    desc: 'Physical education and sport are integral parts of student life at MTC. Students participate in organised sports competitions, training programmes and recreational activities.',
    items: ['Football', 'Basketball', 'Volleyball', 'Athletics', 'Table Tennis', 'Chess'],
  },
  {
    id: 'projects', icon: Trophy, title: 'Student Projects & Competitions', img: galleryAuto3,
    desc: 'MTC students regularly develop and present practical projects that demonstrate their technical skills and participate in national TVET competitions and exhibitions.',
    items: ['Annual Technical Exhibition', 'National Skills Competition', 'Innovation Challenge', 'Community Projects', 'Industry Partnerships'],
  },
  {
    id: 'culture', icon: Music, title: 'Culture & School Community', img: galleryFood2,
    desc: 'MTC celebrates Rwandan culture and fosters a strong school community through cultural events, school celebrations, performances and collaborative activities.',
    items: ['Cultural Day', 'National Celebrations', 'Music & Performance', 'School Magazine', 'Alumni Network'],
  },
]

export default function SchoolLifePage() {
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
            Life at MTC
          </h1>
          <p className="text-white/60 text-lg leading-relaxed">
            Beyond the classroom, MTC provides a rich boarding community life that
            shapes confident, well-rounded and responsible graduates.
          </p>
        </div>
      </section>

      {/* Visual mosaic */}
      <section className="bg-white">
        <div className="grid grid-cols-2 md:grid-cols-4 h-80 md:h-96">
          {MOSAIC.map((src, i) => (
            <div key={i} className="overflow-hidden group cursor-pointer">
              <img
                src={src}
                alt={`MTC school life ${i + 1}`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Life sections */}
      {LIFE_SECTIONS.map((sec, idx) => (
        <section key={sec.id} id={sec.id}
          className={`section ${idx % 2 === 0 ? 'bg-white' : 'bg-cream'}`}>
          <div className="site-container">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className={idx % 2 === 1 ? 'lg:order-2' : ''}>
                <div className="inline-flex items-center gap-2 mb-5">
                  <sec.icon size={20} className="text-gold" />
                  <span className="text-xs font-semibold uppercase tracking-widest text-gold">{sec.title}</span>
                </div>
                <h2 className="section-title">{sec.title}</h2>
                <p className="body-md mb-6">{sec.desc}</p>
                <div className="flex flex-wrap gap-2">
                  {sec.items.map(item => (
                    <span key={item} className="text-xs bg-white border border-gray-200 text-charcoal px-3 py-1.5 font-medium">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className={`aspect-[4/3] overflow-hidden ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                <img
                  src={sec.img}
                  alt={sec.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* Boarding */}
      <section className="section bg-navy">
        <div className="site-container text-center">
          <div className="w-12 h-1 bg-gold mx-auto mb-6" />
          <h2 className="font-display text-3xl lg:text-4xl font-semibold text-white mb-4">Boarding Life</h2>
          <p className="text-white/60 text-lg max-w-2xl mx-auto mb-10">
            MTC is a full boarding school providing students with a structured, safe and
            supportive residential environment that enables full focus on learning and development.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {['Safe Dormitories', 'Dining Hall & Meals', 'Medical Care', 'Evening Study'].map(item => (
              <div key={item} className="bg-white/10 p-4 text-center">
                <Users size={22} className="text-gold mx-auto mb-2" />
                <div className="text-white text-sm font-medium">{item}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-sm bg-gold">
        <div className="site-container flex flex-col md:flex-row items-center justify-between gap-5">
          <div>
            <h3 className="font-display font-semibold text-white text-2xl">See More at MTC</h3>
            <p className="text-white/80 text-sm mt-1">Browse our photo gallery for a closer look at campus life.</p>
          </div>
          <Link to="/gallery" className="btn-white group">
            View Gallery <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
