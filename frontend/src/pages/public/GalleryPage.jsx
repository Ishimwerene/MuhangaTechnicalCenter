import { useState } from 'react'
import { X, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'
import nitSod1 from '@/assets/programmes/nit-sod-1.jpg'
import nitSod2 from '@/assets/programmes/nit-sod-2.jpg'
import nitSod3 from '@/assets/programmes/nit-sod-3.jpg'
import nitSod4 from '@/assets/programmes/nit-sod-4.jpg'
import auto1 from '@/assets/programmes/auto-1.jpg'
import auto2 from '@/assets/programmes/auto-2.jpg'
import galleryAuto1 from '@/assets/programmes/gallery-auto-1.jpg'
import galleryAuto2 from '@/assets/programmes/gallery-auto-2.jpg'
import galleryAuto3 from '@/assets/programmes/gallery-auto-3.jpg'
import galleryAuto4 from '@/assets/programmes/gallery-auto-4.jpg'
import fbo1 from '@/assets/programmes/fbo-1.jpg'
import fbo2 from '@/assets/programmes/fbo-2.jpg'
import galleryFood1 from '@/assets/programmes/gallery-food-1.jpg'
import galleryFood2 from '@/assets/programmes/gallery-food-2.jpg'
import galleryFood3 from '@/assets/programmes/gallery-food-3.jpg'
import galleryFood4 from '@/assets/programmes/gallery-food-4.jpg'
import galleryFood5 from '@/assets/programmes/gallery-food-5.jpg'
import galleryFood6 from '@/assets/programmes/gallery-food-6.jpg'
import galleryCampus from '@/assets/programmes/gallery-campus.jpg'

const CATS = [
  'All',
  'ICT & Networking',
  'Software Development',
  'Automobile Technology',
  'Food & Beverage',
  'Culinary Arts',
  'Campus Life',
]

// Real MTC photographs, classified by department
const RAW = [
  { src: nitSod1,       cat: 'ICT & Networking',      alt: 'Networking & Internet Technology students' },
  { src: nitSod2,       cat: 'Software Development',  alt: 'Software Development students at work' },
  { src: nitSod3,       cat: 'Software Development',  alt: 'Programming practical session' },
  { src: nitSod4,       cat: 'ICT & Networking',      alt: 'Networking laboratory' },
  { src: auto1,         cat: 'Automobile Technology', alt: 'Automobile workshop training' },
  { src: auto2,          cat: 'Automobile Technology', alt: 'Vehicle mechanics practical' },
  { src: galleryAuto1,   cat: 'Automobile Technology', alt: 'Engine maintenance session' },
  { src: galleryAuto2,   cat: 'Automobile Technology', alt: 'Automobile workshop activity' },
  { src: galleryAuto3,   cat: 'Automobile Technology', alt: 'Vehicle diagnostics training' },
  { src: galleryAuto4,   cat: 'Automobile Technology', alt: 'Automotive practical training' },
  { src: fbo1,           cat: 'Food & Beverage',       alt: 'Food & Beverage Operations training' },
  { src: galleryFood1,   cat: 'Food & Beverage',       alt: 'Food & Beverage practical class' },
  { src: galleryFood2,   cat: 'Food & Beverage',       alt: 'Catering practice' },
  { src: galleryFood4,   cat: 'Food & Beverage',       alt: 'Hospitality training session' },
  { src: galleryFood5,   cat: 'Food & Beverage',       alt: 'Food production practical' },
  { src: fbo2,           cat: 'Culinary Arts',         alt: 'Culinary Arts students' },
  { src: galleryFood3,   cat: 'Culinary Arts',         alt: 'Professional cooking class' },
  { src: galleryFood6,   cat: 'Culinary Arts',         alt: 'Kitchen management training' },
  { src: galleryCampus,  cat: 'Campus Life',            alt: 'MTC campus' },
]

const ITEMS = RAW.map((r, i) => ({ id: i, tall: i % 7 === 0, ...r }))

function LightBox({ item, items, onClose }) {
  const [current, setCurrent] = useState(items.findIndex(x => x.id === item.id))
  const prev = () => setCurrent(c => (c - 1 + items.length) % items.length)
  const next = () => setCurrent(c => (c + 1) % items.length)

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
         onClick={onClose}>
      <button onClick={onClose}
        className="absolute top-5 right-5 text-white/60 hover:text-white transition-colors z-10">
        <X size={28} />
      </button>
      <button onClick={e => { e.stopPropagation(); prev() }}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-10 p-2">
        <ChevronLeft size={32} />
      </button>
      <button onClick={e => { e.stopPropagation(); next() }}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white z-10 p-2">
        <ChevronRight size={32} />
      </button>

      <div className="max-w-5xl w-full max-h-[90vh] px-16"
           onClick={e => e.stopPropagation()}>
        <img
          src={items[current].src}
          alt={items[current].alt}
          className="w-full max-h-[80vh] object-contain"
        />
        <div className="text-center mt-3 text-white/40 text-xs">
          {current + 1} / {items.length} · {items[current].cat}
        </div>
      </div>
    </div>
  )
}

export default function GalleryPage() {
  const [cat,      setCat]      = useState('All')
  const [lightbox, setLightbox] = useState(null)

  const filtered = ITEMS.filter(i => cat === 'All' || i.cat === cat)

  return (
    <div>
      <PublicNav />

      {/* Hero */}
      <section className="bg-navy py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative site-container">
          <div className="w-12 h-1 bg-gold mb-6" />
          <h1 className="font-display text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">
            Photo Gallery
          </h1>
          <p className="text-white/60 text-lg max-w-xl">
            A visual record of campus life, workshops, events, sports and student activities
            at Muhanga Technical Center.
          </p>
        </div>
      </section>

      {/* Filter bar */}
      <div className="bg-cream border-b border-gray-200 py-4 sticky top-16 z-30">
        <div className="site-container flex gap-2 overflow-x-auto">
          {CATS.map(c => (
            <button key={c} onClick={() => setCat(c)}
              className={`flex-shrink-0 px-4 py-1.5 text-sm font-semibold transition-colors
                          ${cat === c
                            ? 'bg-navy text-white'
                            : 'bg-white border border-gray-200 text-charcoal hover:border-navy hover:text-navy'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Masonry grid */}
      <section className="section bg-white">
        <div className="site-container">
          <div className="columns-2 md:columns-3 lg:columns-4 gap-2">
            {filtered.map(item => (
              <div key={item.id}
                className="break-inside-avoid mb-2 group relative overflow-hidden cursor-pointer"
                onClick={() => setLightbox(item)}>
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-navy/0 group-hover:bg-navy/40 transition-colors
                                flex items-center justify-center">
                  <ZoomIn size={24} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2.5
                                bg-gradient-to-t from-black/60 to-transparent
                                opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-white text-xs font-semibold">{item.cat}</span>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-charcoal-muted text-center italic mt-8">
            Real photographs from MTC workshops, laboratories and campus life.
          </p>
        </div>
      </section>

      {lightbox && (
        <LightBox item={lightbox} items={filtered} onClose={() => setLightbox(null)} />
      )}
      <PublicFooter />
    </div>
  )
}
