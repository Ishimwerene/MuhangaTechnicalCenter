import { useState } from 'react'
import { X, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'
import { IMG } from '@/assets/images'

const CATS = ['All', 'Campus', 'Students', 'Workshops', 'Classrooms', 'Events', 'Sports']

const ITEMS = IMG.gallery.map((src, i) => ({
  id:    i,
  src,
  cat:   CATS[1 + (i % (CATS.length - 1))],
  alt:   `MTC gallery photo ${i + 1}`,
  tall:  i % 7 === 0 || i % 11 === 0,
}))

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
            These images are placeholder photography. Actual MTC photographs will replace them
            after submission with appropriate consent and approval from school management.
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
