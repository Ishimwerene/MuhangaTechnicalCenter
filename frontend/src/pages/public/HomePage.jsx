import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight, ChevronDown, Wrench, Wifi, Building2,
  Car, UtensilsCrossed, Cpu, CheckCircle2, Calendar,
  BookOpen, Users, Award, Lightbulb, ShieldCheck,
} from 'lucide-react'
import api from '@/api/client'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'
import { IMG } from '@/assets/images'
import nitSod1 from '@/assets/programmes/nit-sod-1.jpg'
import nitSod2 from '@/assets/programmes/nit-sod-2.jpg'
import nitSod3 from '@/assets/programmes/nit-sod-3.jpg'
import nitSod4 from '@/assets/programmes/nit-sod-4.jpg'
import schoolIntroReal from '@/assets/programmes/school-intro.jpg'
import auto1 from '@/assets/programmes/auto-1.jpg'
import auto2 from '@/assets/programmes/auto-2.jpg'
import fbo1 from '@/assets/programmes/fbo-1.jpg'
import fbo2 from '@/assets/programmes/fbo-2.jpg'
// Gallery — real photos
import galleryAuto1 from '@/assets/programmes/gallery-auto-1.jpg'
import galleryAuto2 from '@/assets/programmes/gallery-auto-2.jpg'
import galleryAuto3 from '@/assets/programmes/gallery-auto-3.jpg'
import galleryAuto4 from '@/assets/programmes/gallery-auto-4.jpg'
import galleryFood1 from '@/assets/programmes/gallery-food-1.jpg'
import galleryFood2 from '@/assets/programmes/gallery-food-2.jpg'
import galleryFood3 from '@/assets/programmes/gallery-food-3.jpg'
import galleryFood4 from '@/assets/programmes/gallery-food-4.jpg'
import galleryFood5 from '@/assets/programmes/gallery-food-5.jpg'
import galleryFood6 from '@/assets/programmes/gallery-food-6.jpg'
import galleryCampus from '@/assets/programmes/gallery-campus.jpg'

// ── Programmes ─────────────────────────────────────────────────
const PROGRAMMES = [
  { code: 'SOD', name: 'Software Development',             desc: 'Programming, web development and digital solutions.', levels: 'L3 · L4 · L5', icon: Cpu,            img: nitSod2,  color: 'bg-blue-700' },
  { code: 'NIT', name: 'Networking & Internet Tech.',      desc: 'Network infrastructure and IT system administration.', levels: 'L3 · L4 · L5', icon: Wifi,           img: nitSod1,  color: 'bg-teal-700' },
  { code: 'BCT', name: 'Building Construction',            desc: 'Construction management and building techniques.',     levels: 'L3 · L4 · L5', icon: Building2,      img: IMG.bct,  color: 'bg-amber-700' },
  { code: 'AUT', name: 'Automobile Technology',            desc: 'Vehicle mechanics and automotive diagnostics.',        levels: 'L3 · L4 · L5', icon: Car,            img: auto1,    color: 'bg-red-700' },
  { code: 'FBO', name: 'Food & Beverage Operations',       desc: 'Hospitality management and professional catering.',   levels: 'L3 · L4 · L5', icon: UtensilsCrossed,img: fbo1,     color: 'bg-green-700' },
  { code: 'CA',  name: 'Culinary Arts',                    desc: 'Professional cooking and kitchen management.',        levels: 'L1',            icon: Wrench,         img: fbo2,    color: 'bg-purple-700' },
]

const WHY_MTC = [
  { icon: BookOpen,     title: 'Practical Technical Education',       desc: 'Hands-on training in fully equipped workshops, labs and facilities.' },
  { icon: Users,        title: 'Experienced Teaching Staff',          desc: 'Dedicated educators with industry experience and professional qualifications.' },
  { icon: Lightbulb,    title: 'Innovation & Technology',             desc: 'Modern tools, current technologies and a forward-looking curriculum.' },
  { icon: Award,        title: 'Nationally Recognised Qualifications',desc: 'NESA and RTB accredited programmes at L1 through L5.' },
  { icon: ShieldCheck,  title: 'Safe Boarding Environment',           desc: 'A secure, structured and supportive residential learning community.' },
  { icon: CheckCircle2, title: 'Career Ready Graduates',              desc: 'Students leave with the skills employers and industry demand.' },
]

// Real MTC photos, classified by department — used by the gallery preview
const GALLERY = [
  { src: nitSod1,    cat: 'ICT & Networking' },
  { src: nitSod2,    cat: 'Software Development' },
  { src: nitSod3,    cat: 'ICT Laboratory' },
  { src: nitSod4,    cat: 'Networking Class' },
  { src: auto1,      cat: 'Automobile Workshop' },
  { src: auto2,      cat: 'Automobile Workshop' },
  { src: galleryAuto1, cat: 'Automobile Technology' },
  { src: galleryAuto2, cat: 'Automobile Technology' },
  { src: galleryAuto3, cat: 'Vehicle Mechanics' },
  { src: galleryAuto4, cat: 'Vehicle Mechanics' },
  { src: fbo1,       cat: 'Food & Beverage' },
  { src: fbo2,       cat: 'Culinary Arts' },
  { src: galleryFood1, cat: 'Food & Beverage' },
  { src: galleryFood2, cat: 'Catering Practice' },
  { src: galleryFood3, cat: 'Culinary Arts' },
  { src: galleryFood4, cat: 'Hospitality Training' },
  { src: galleryFood5, cat: 'Food Production' },
  { src: galleryFood6, cat: 'Culinary Arts' },
  { src: galleryCampus, cat: 'Campus Life' },
]

const LIFE_IMGS = [
  { src: schoolIntroReal, tall: true,  alt: 'MTC students in class' },
  { src: nitSod3,          tall: false, alt: 'Software Development students' },
  { src: galleryAuto1,     tall: false, alt: 'Automobile workshop session' },
  { src: galleryFood2,     tall: true,  alt: 'Catering practical training' },
  { src: nitSod4,          tall: false, alt: 'Networking laboratory' },
  { src: galleryCampus,    tall: false, alt: 'MTC campus life' },
]

// ── Hero ───────────────────────────────────────────────────────
function Hero() {
  return (
    <section className="relative min-h-[92vh] flex items-end overflow-hidden bg-navy-dark">
      {/* Video background */}
      <video
        autoPlay muted loop playsInline
        className="absolute inset-0 w-full h-full object-cover object-center"
        poster={IMG.hero}
      >
        <source src="/hero-video.mp4" type="video/mp4" />
        {/* Fallback image if video fails */}
        <img src={IMG.hero} alt="Muhanga Technical Center campus" className="absolute inset-0 w-full h-full object-cover" />
      </video>
      <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/95 via-navy-dark/55 to-navy/30" />

      <div className="relative site-container pb-20 pt-32 w-full">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-gold/20 border border-gold/40
                          text-gold text-xs font-semibold uppercase tracking-widest px-4 py-1.5 mb-8">
            Muhanga District · Southern Province · Rwanda
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white
                         leading-[1.05] tracking-tight mb-6">
            Building Skills.<br />
            Inspiring Innovation.<br />
            <span className="text-gold">Shaping the Future.</span>
          </h1>

          <p className="text-lg text-white/70 leading-relaxed mb-10 max-w-xl">
            At Muhanga Technical Center, we empower students with practical technical skills,
            knowledge and values to become responsible professionals and innovators.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link to="/about" className="btn-white group">
              Discover MTC
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/academics" className="btn-white-outline group">
              Explore Our Programmes
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>

      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/40">
        <span className="text-xs tracking-widest uppercase">Scroll</span>
        <ChevronDown size={16} className="animate-bounce" />
      </div>
    </section>
  )
}

// ── Introduction ───────────────────────────────────────────────
function Introduction() {
  return (
    <section className="section bg-white">
      <div className="site-container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div className="relative">
            <img
              src={schoolIntroReal}
              alt="MTC students in classroom"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="absolute -bottom-5 -right-5 w-32 h-32 bg-gold/15 border-2 border-gold/30 hidden md:block" />
          </div>

          <div>
            <div className="gold-rule" />
            <h2 className="section-title">A Technical Education Built for Real-World Impact</h2>
            <p className="body-lg mb-5">
              Muhanga Technical Center (MTC) is a private boarding Technical Secondary School
              accredited by NESA and RTB, offering vocational and technical programmes from
              Level 1 through Level 5.
            </p>
            <p className="body-md mb-8 text-charcoal-muted">
              Our mission is to equip every student with the practical skills, professional
              knowledge and personal values needed to contribute meaningfully to Rwanda's
              growing technical economy and beyond.
            </p>

            <div className="grid grid-cols-3 gap-6 mb-8 pb-8 border-b border-gray-100">
              {[
                { number: '8+',    label: 'Technical Programmes' },
                { number: 'L1–L5', label: 'Qualification Levels' },
                { number: '100%',  label: 'Practical Training' },
              ].map(f => (
                <div key={f.label} className="text-center">
                  <div className="font-display text-3xl font-bold text-navy">{f.number}</div>
                  <div className="text-xs text-charcoal-muted font-medium mt-1 leading-tight">{f.label}</div>
                </div>
              ))}
            </div>

            <Link to="/about" className="btn-navy group">
              Learn About MTC
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Programmes ─────────────────────────────────────────────────
function Programmes() {
  return (
    <section className="section bg-cream">
      <div className="site-container">
        <div className="text-center mb-12">
          <div className="gold-rule mx-auto" />
          <h2 className="section-title mx-auto">Academic Programmes</h2>
          <p className="section-subtitle mx-auto text-center">
            Industry-aligned technical programmes designed to deliver practical expertise
            and nationally recognised qualifications.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {PROGRAMMES.map(p => (
            <Link to="/academics" key={p.code}
              className="group bg-white overflow-hidden hover:shadow-card transition-all duration-300 flex flex-col">
              <div className="relative overflow-hidden aspect-[16/9]">
                <img
                  src={p.img}
                  alt={p.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className={`absolute top-3 left-3 ${p.color} text-white text-xs font-bold uppercase tracking-widest px-2.5 py-1`}>
                  {p.code}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display font-semibold text-navy text-lg leading-tight mb-2">{p.name}</h3>
                <p className="text-sm text-charcoal-muted leading-relaxed mb-4 flex-1">{p.desc}</p>
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <span className="text-xs font-semibold text-gold uppercase tracking-wide">
                    Levels: {p.levels}
                  </span>
                  <span className="text-navy text-sm font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                    Learn more <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link to="/academics" className="btn-navy-outline group">
            View All Programmes
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  )
}

// ── NIT & SOD Spotlight ────────────────────────────────────────
const SPOTLIGHT_PROGRAMMES = [
  {
    code:    'SOD',
    name:    'Software Development',
    color:   'bg-blue-700',
    accent:  '#1d4ed8',
    levels:  'Level 3 · Level 4 · Level 5',
    img:     nitSod2,
    thumb:   nitSod3,
    intro:   'Software Development at MTC trains students to design, build and deploy real-world digital solutions. From web and mobile applications to database management and algorithms, students gain hands-on experience with modern technologies used across industry.',
    skills:  ['Web & Mobile Development', 'Database Management', 'Algorithms & Logic', 'Professional English for IT', 'Project Management'],
  },
  {
    code:    'NIT',
    name:    'Networking & Internet Technology',
    color:   'bg-teal-700',
    accent:  '#0f766e',
    levels:  'Level 3 · Level 4 · Level 5',
    img:     nitSod1,
    thumb:   nitSod4,
    intro:   'The NIT programme develops skilled network engineers capable of designing, installing and maintaining modern IT infrastructure. Students work with real networking equipment, learning everything from local area networks to enterprise-level systems and cybersecurity fundamentals.',
    skills:  ['Network Design & Installation', 'Cisco Routing & Switching', 'Cybersecurity Fundamentals', 'Server Administration', 'Technical Support'],
  },
  {
    code:    'AUT',
    name:    'Automobile Technology',
    color:   'bg-red-700',
    accent:  '#b91c1c',
    levels:  'Level 3 · Level 4 · Level 5',
    img:     auto1,
    thumb:   auto2,
    intro:   'The Automobile Technology programme equips students with comprehensive skills in vehicle maintenance, diagnostics and repair. Working on real vehicles in our fully equipped garage workshop, students master both mechanical and modern electronic automotive systems.',
    skills:  ['Engine Mechanics & Repair', 'Electrical & Electronics', 'Vehicle Diagnostics', 'Transmission Systems', 'Automotive Safety'],
  },
]

function NitSodSpotlight() {
  return (
    <section className="section bg-slate-50 overflow-hidden">
      <div className="site-container">
        <div className="text-center mb-12">
          <div className="gold-rule mx-auto" />
          <h2 className="section-title mx-auto">Featured Technical Programmes</h2>
          <p className="section-subtitle mx-auto text-center">
            Our ICT-focused programmes prepare students for Rwanda's rapidly growing digital economy
            and beyond — with practical skills, industry certifications and career-ready competencies.
          </p>
        </div>

        <div className="space-y-16">
          {SPOTLIGHT_PROGRAMMES.map((prog, idx) => (
            <div key={prog.code}
              className={`grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center ${idx % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>

              {/* Image side */}
              <div className={`relative ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <div className="relative overflow-hidden aspect-[4/3] shadow-2xl">
                  <img src={prog.img} alt={prog.name}
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-tr from-black/40 to-transparent" />
                  <div className={`absolute top-5 left-5 ${prog.color} text-white text-sm font-bold uppercase tracking-widest px-4 py-2 shadow-lg`}>
                    {prog.code}
                  </div>
                </div>
                {/* Accent photos */}
                <div className="absolute -bottom-4 -right-4 w-32 h-24 overflow-hidden shadow-xl hidden md:block border-4 border-white">
                  <img src={prog.thumb} alt={prog.name + ' lab'}
                    className="w-full h-full object-cover" />
                </div>
              </div>

              {/* Content side */}
              <div className={idx % 2 === 1 ? 'lg:order-1' : ''}>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-4"
                  style={{ color: prog.accent }}>
                  <span className="w-8 h-0.5 inline-block" style={{ backgroundColor: prog.accent }} />
                  {prog.levels}
                </div>
                <h3 className="font-display text-3xl font-bold text-navy leading-tight mb-4">
                  {prog.name}
                </h3>
                <p className="text-charcoal-muted text-base leading-relaxed mb-6">
                  {prog.intro}
                </p>

                {/* Skills */}
                <div className="mb-8">
                  <div className="text-xs font-bold uppercase tracking-widest text-charcoal-muted mb-3">
                    Key Competencies
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {prog.skills.map(s => (
                      <span key={s} className="flex items-center gap-1.5 text-sm font-medium bg-white border border-slate-200 text-navy px-3 py-1.5 rounded-full shadow-sm">
                        <CheckCircle2 size={13} style={{ color: prog.accent }} />
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <Link to="/academics" className="btn-navy-outline group inline-flex">
                  Learn About {prog.code}
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom stats strip */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 p-8 bg-navy text-white">
          {[
            { n: '3',      label: 'Qualification Levels',    sub: 'L3 through L5' },
            { n: '100%',   label: 'Practical Training',      sub: 'Real equipment & labs' },
            { n: 'NESA',   label: 'Accredited Programmes',   sub: 'RTB Recognised' },
            { n: 'Career', label: 'Ready Graduates',         sub: 'Industry aligned' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <div className="font-display text-3xl font-bold text-gold mb-1">{s.n}</div>
              <div className="text-sm font-semibold text-white">{s.label}</div>
              <div className="text-xs text-white/50 mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Why MTC ────────────────────────────────────────────────────
function WhyMTC() {
  return (
    <section className="section bg-navy">
      <div className="site-container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
          <div>
            <div className="w-12 h-1 bg-gold mb-5" />
            <h2 className="font-display text-3xl lg:text-4xl font-semibold text-white leading-tight mb-5">
              Why Choose Muhanga Technical Center?
            </h2>
            <p className="text-white/60 text-base leading-relaxed mb-8">
              We combine rigorous technical education with practical hands-on training,
              guided by experienced instructors inside a safe and structured boarding environment.
            </p>
            <Link to="/about" className="btn-gold group">
              Our Story <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {WHY_MTC.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4">
                <div className="w-10 h-10 bg-gold/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon size={18} className="text-gold" />
                </div>
                <div>
                  <div className="font-semibold text-white text-sm mb-1">{title}</div>
                  <div className="text-white/55 text-sm leading-relaxed">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── School Life ────────────────────────────────────────────────
function SchoolLife() {
  return (
    <section className="section bg-white">
      <div className="site-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="gold-rule" />
            <h2 className="section-title">Life at MTC</h2>
            <p className="section-subtitle">
              A vibrant boarding community where students learn, grow, compete and create together.
            </p>
          </div>
          <Link to="/school-life" className="btn-navy-outline flex-shrink-0 group">
            View School Life <ArrowRight size={16} />
          </Link>
        </div>

        {/* Editorial mosaic */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {LIFE_IMGS.map((img, i) => (
            <div key={i}
              className={`overflow-hidden group cursor-pointer
                          ${img.tall ? 'row-span-2' : ''}`}>
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className={`w-full object-cover transition-transform duration-500 group-hover:scale-105
                             ${img.tall ? 'h-full min-h-[320px]' : 'h-40 md:h-48'}`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── News ───────────────────────────────────────────────────────
function NewsSection() {
  const { data } = useQuery({
    queryKey: ['public-news'],
    queryFn:  () => api.get('/content/public/?type=news&status=published'),
  })
  const items = data?.data?.results || data?.data || []

  const fallback = [
    { id: 1, title: 'MTC Students Excel at National Technical Skills Competition 2026', category: 'Achievement', date: 'December 2026', img: IMG.news1 },
    { id: 2, title: 'New Computer Laboratory Opened — MTC Expands IT Facilities',       category: 'Campus',      date: 'November 2026', img: IMG.news2 },
    { id: 3, title: 'Annual Technical Exhibition 2026 — Project Highlights',             category: 'Events',      date: 'October 2026',  img: IMG.news3 },
  ]
  const display = items.length ? items : fallback

  return (
    <section className="section bg-cream">
      <div className="site-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="gold-rule" />
            <h2 className="section-title">Latest News & Announcements</h2>
          </div>
          <Link to="/news" className="btn-navy-outline flex-shrink-0 group">
            All News <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Featured */}
          <Link to={`/news/${display[0]?.id}`}
            className="md:col-span-1 group flex flex-col bg-white hover:shadow-card transition-all duration-300">
            <div className="aspect-[3/2] overflow-hidden">
              <img
                src={display[0]?.cover_image_url || display[0]?.img || IMG.news1}
                alt={display[0]?.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <span className="label-sm text-gold">{display[0]?.category || 'News'}</span>
              <h3 className="font-display font-semibold text-navy text-xl leading-snug mt-2 mb-2">
                {display[0]?.title}
              </h3>
              <span className="text-xs text-charcoal-muted">
                {display[0]?.publish_date || display[0]?.date}
              </span>
            </div>
          </Link>

          {/* Two smaller */}
          <div className="md:col-span-2 flex flex-col gap-5">
            {display.slice(1, 3).map((item, i) => (
              <Link to={`/news/${item.id}`} key={i}
                className="group flex gap-4 bg-white p-4 hover:shadow-card transition-all duration-300">
                <div className="w-28 h-20 overflow-hidden flex-shrink-0">
                  <img
                    src={item?.cover_image_url || item?.img || IMG.news2}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <span className="label-sm text-gold">{item?.category || 'Campus'}</span>
                  <h4 className="font-display font-semibold text-navy text-base leading-snug mt-1 mb-1
                                 group-hover:text-navy-muted transition-colors line-clamp-2">
                    {item.title}
                  </h4>
                  <span className="text-xs text-charcoal-muted">
                    {item?.publish_date || item?.date}
                  </span>
                </div>
              </Link>
            ))}
            <Link to="/news" className="text-sm font-semibold text-navy flex items-center gap-2
                                        hover:text-navy-muted transition-colors mt-auto">
              View all news and announcements <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Gallery Preview ─────────────────────────────────────────────
function GalleryPreview() {
  const categories = [...new Set(GALLERY.map(g => g.cat))]
  return (
    <section className="section bg-white">
      <div className="site-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="gold-rule" />
            <h2 className="section-title">Photo Gallery</h2>
            <p className="section-subtitle">
              Real moments from our workshops, laboratories and campus life at MTC.
            </p>
          </div>
          <Link to="/gallery" className="btn-navy-outline flex-shrink-0 group">
            View Full Gallery <ArrowRight size={16} />
          </Link>
        </div>

        {/* Category legend */}
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map(c => (
            <span key={c}
              className="text-xs font-semibold text-navy bg-cream border border-gold/30 px-3 py-1.5 uppercase tracking-wide">
              {c}
            </span>
          ))}
        </div>

        {/* Classified real photos with category captions */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {GALLERY.slice(0, 8).map((g, i) => (
            <Link to="/gallery" key={i}
              className="relative aspect-square overflow-hidden group block">
              <img
                src={g.src}
                alt={`${g.cat} at MTC`}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent
                              opacity-90 group-hover:opacity-100 transition-opacity">
                <span className="block px-2 py-1.5 text-[10px] font-semibold text-white uppercase tracking-wide">
                  {g.cat}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Events ──────────────────────────────────────────────────────
function UpcomingEvents() {
  const events = [
    { date: '15', month: 'Jan 2027', title: 'Academic Year 2027/2028 Opening Ceremony',  location: 'MTC Main Hall', desc: 'Official opening of the new academic year with all students, staff and invited guests.' },
    { date: '10', month: 'Feb 2027', title: 'Technical Skills Exhibition',               location: 'MTC Workshops',  desc: 'Annual student project showcase demonstrating practical skills across all programmes.' },
    { date: '05', month: 'Mar 2027', title: 'Admission Open Day',                        location: 'MTC Campus',     desc: 'Prospective students and parents are invited to tour facilities and meet teaching staff.' },
  ]
  return (
    <section className="section bg-cream">
      <div className="site-container">
        <div className="text-center mb-12">
          <div className="gold-rule mx-auto" />
          <h2 className="section-title mx-auto">Upcoming Events</h2>
        </div>
        <div className="max-w-3xl mx-auto space-y-4">
          {events.map((e, i) => (
            <div key={i}
              className="flex gap-6 bg-white p-5 hover:shadow-card transition-all duration-200 group cursor-pointer">
              <div className="flex-shrink-0 text-center w-14">
                <div className="font-display font-bold text-3xl text-navy leading-none">{e.date}</div>
                <div className="text-xs text-charcoal-muted font-medium mt-1">{e.month}</div>
              </div>
              <div className="border-l border-gold/40 pl-6 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar size={12} className="text-gold" />
                  <span className="text-xs text-gold font-semibold uppercase tracking-wide">{e.location}</span>
                </div>
                <h4 className="font-display font-semibold text-navy text-lg leading-snug mb-1 group-hover:text-navy-muted transition-colors">
                  {e.title}
                </h4>
                <p className="text-sm text-charcoal-muted leading-relaxed">{e.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── CTA ─────────────────────────────────────────────────────────
function CallToAction() {
  return (
    <section className="relative py-24 bg-navy overflow-hidden">
      <div className="absolute inset-0 opacity-5"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
      <div className="relative site-container text-center">
        <div className="gold-rule mx-auto" />
        <h2 className="font-display text-3xl lg:text-5xl font-bold text-white mb-5 max-w-2xl mx-auto leading-tight">
          Your Future Starts With the Right Skills.
        </h2>
        <p className="text-white/60 text-lg mb-10 max-w-xl mx-auto">
          Join a community of learners, innovators and skilled professionals.
          Discover what MTC can offer you.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link to="/academics" className="btn-gold group">
            Explore Programmes <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link to="/contact" className="btn-white-outline group">
            Contact MTC <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <PublicNav />
      <Hero />
      <Introduction />
      <Programmes />
      <NitSodSpotlight />
      <WhyMTC />
      <SchoolLife />
      <NewsSection />
      <GalleryPreview />
      <UpcomingEvents />
      <CallToAction />
      <PublicFooter />
    </div>
  )
}
