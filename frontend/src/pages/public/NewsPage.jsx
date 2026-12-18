import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, Search, Calendar } from 'lucide-react'
import api from '@/api/client'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'

const CATEGORIES = ['All', 'News', 'Announcement', 'Event', 'Notice']

function CoverImage({ item, className = '' }) {
  if (item?.cover_image_url) {
    return <img src={item.cover_image_url} alt={item.title} className={className} loading="lazy" />
  }
  return <div className={`bg-navy/10 ${className}`} />
}

export default function NewsPage() {
  const [category, setCategory] = useState('All')
  const [search,   setSearch]   = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['public-content'],
    queryFn:  () => api.get('/content/public/?status=published'),
  })
  const all = data?.data?.results || data?.data || []

  const filtered = all.filter(item => {
    const matchCat = category === 'All' || item.type === category.toLowerCase()
    const matchSearch = !search || item.title.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })
  // Real published content only — no demo/default articles
  const display = filtered

  const dateOf = item => item.publish_date || item.date || ''

  return (
    <div>
      <PublicNav />

      {/* Hero */}
      <section className="bg-navy py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative site-container">
          <div className="w-12 h-1 bg-gold mb-6" />
          <h1 className="font-display text-4xl lg:text-5xl font-700 text-white leading-tight mb-4">
            News & Announcements
          </h1>
          <p className="text-white/60 text-lg max-w-xl">
            Stay informed with the latest news, official announcements and events from
            Muhanga Technical Center.
          </p>
        </div>
      </section>

      {/* Filter bar */}
      <div className="bg-cream border-b border-gray-200 py-4 sticky top-16 z-30">
        <div className="site-container flex flex-col sm:flex-row items-center gap-4">
          <div className="flex gap-2 overflow-x-auto">
            {CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setCat(cat)}
                className={`flex-shrink-0 px-4 py-1.5 text-sm font-semibold transition-colors
                            ${category === cat
                              ? 'bg-navy text-white'
                              : 'bg-white border border-gray-200 text-charcoal hover:border-navy hover:text-navy'}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="relative ml-auto w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 bg-white
                         focus:outline-none focus:border-navy transition-colors"
              placeholder="Search news…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <section className="section bg-white">
        <div className="site-container">
          {isLoading && (
            <div className="text-center py-16 text-charcoal-muted">Loading news…</div>
          )}

          {!isLoading && all.length === 0 && (
            <div className="text-center py-20">
              <div className="font-display text-2xl text-navy/30 mb-2">No news published yet</div>
              <p className="text-charcoal-muted text-sm">
                Official news and announcements will appear here once published by the school.
              </p>
            </div>
          )}

          {!isLoading && all.length > 0 && display.length === 0 && (
            <div className="text-center py-20">
              <div className="font-display text-2xl text-navy/30 mb-2">No results found</div>
              <p className="text-charcoal-muted text-sm">Try a different category or search term.</p>
            </div>
          )}

          {display.length > 0 && (
            <>
              {/* Featured first item */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 pb-12 border-b border-gray-100">
                <div className="aspect-[16/9] lg:aspect-auto overflow-hidden">
                  <CoverImage item={display[0]}
                    className="w-full h-full min-h-[240px] object-cover" />
                </div>
                <div className="flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-3">
                    {display[0].is_urgent && (
                      <span className="bg-red-600 text-white text-xs font-bold uppercase px-2.5 py-1">Important</span>
                    )}
                    <span className="label-sm text-gold capitalize">{display[0].type}</span>
                  </div>
                  <h2 className="font-display font-600 text-navy text-2xl lg:text-3xl leading-snug mb-4">
                    {display[0].title}
                  </h2>
                  {dateOf(display[0]) && (
                    <div className="flex items-center gap-2 text-xs text-charcoal-muted mb-5">
                      <Calendar size={12} />
                      <span>{dateOf(display[0])}</span>
                    </div>
                  )}
                  {display[0].body && (
                    <p className="text-charcoal-muted text-sm leading-relaxed mb-5 line-clamp-3">
                      {display[0].body}
                    </p>
                  )}
                  <Link to={`/news/${display[0].id}`} className="btn-navy self-start group">
                    Read Article <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              {/* Rest in grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {display.slice(1).map(item => (
                  <Link to={`/news/${item.id}`} key={item.id}
                    className="group flex flex-col bg-white border border-gray-100 hover:shadow-card transition-all duration-300">
                    <div className="aspect-[16/9] overflow-hidden">
                      <CoverImage item={item}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-2">
                        {item.is_urgent && (
                          <span className="bg-red-600 text-white text-xs font-bold px-2 py-0.5">Urgent</span>
                        )}
                        <span className="label-sm text-gold capitalize">{item.type}</span>
                      </div>
                      <h3 className="font-display font-600 text-navy text-lg leading-snug mb-2 flex-1
                                     group-hover:text-navy-muted transition-colors">
                        {item.title}
                      </h3>
                      {dateOf(item) && (
                        <div className="flex items-center gap-2 text-xs text-charcoal-muted mt-auto pt-3 border-t border-gray-50">
                          <Calendar size={11} />
                          <span>{dateOf(item)}</span>
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
