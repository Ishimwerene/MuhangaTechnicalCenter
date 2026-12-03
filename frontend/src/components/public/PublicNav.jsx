import { useState, useEffect, useRef } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X, ChevronDown, Phone, Mail } from 'lucide-react'
import clsx from 'clsx'
import logo from '@/assets/mtc-logo.png'

const NAV = [
  { label: 'Home', to: '/' },
  {
    label: 'About MTC', to: '/about',
    children: [
      { label: 'Our History',   to: '/about#history' },
      { label: 'Vision & Mission', to: '/about#vision' },
      { label: 'Leadership',    to: '/about#leadership' },
      { label: 'Facilities',   to: '/about#facilities' },
    ],
  },
  {
    label: 'Academics', to: '/academics',
    children: [
      { label: 'Software Development',       to: '/academics#sod' },
      { label: 'Networking & IT',             to: '/academics#nit' },
      { label: 'Building Construction',       to: '/academics#bct' },
      { label: 'Automobile Technology',       to: '/academics#aut' },
      { label: 'Food & Beverage Operations',  to: '/academics#fbo' },
      { label: 'All Programmes',              to: '/academics' },
    ],
  },
  { label: 'Admissions', to: '/admissions' },
  {
    label: 'School Life', to: '/school-life',
    children: [
      { label: 'Activities & Clubs', to: '/school-life#clubs' },
      { label: 'Sports',             to: '/school-life#sports' },
      { label: 'Student Projects',   to: '/school-life#projects' },
    ],
  },
  { label: 'News & Events', to: '/news' },
  { label: 'Gallery',       to: '/gallery' },
  { label: 'Contact',       to: '/contact' },
]

function DropdownMenu({ items }) {
  return (
    <div className="absolute top-full left-0 mt-1 w-56 bg-white shadow-editorial border-t-2 border-gold
                    opacity-0 invisible group-hover:opacity-100 group-hover:visible
                    translate-y-1 group-hover:translate-y-0 transition-all duration-200 z-50">
      {items.map(item => (
        <Link key={item.to} to={item.to}
          className="block px-5 py-2.5 text-sm text-charcoal hover:bg-cream hover:text-navy
                     font-medium border-b border-gray-50 last:border-0 transition-colors">
          {item.label}
        </Link>
      ))}
    </div>
  )
}

export default function PublicNav() {
  const [scrolled,     setScrolled]     = useState(false)
  const [mobileOpen,   setMobileOpen]   = useState(false)
  const [mobileExpand, setMobileExpand] = useState(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      {/* ── Top info bar ── */}
      <div className="bg-navy-dark text-white/70 text-xs py-1.5 hidden md:block">
        <div className="site-container flex items-center justify-between">
          <span className="font-medium text-white/80">Muhanga Technical Center — Muhanga District, Southern Province, Rwanda</span>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5"><Phone size={11}/> [Confirm with MTC]</span>
            <span className="flex items-center gap-1.5"><Mail size={11}/> info@muhanga.com</span>
          </div>
        </div>
      </div>

      {/* ── Main navbar ── */}
      <header className={clsx(
        'sticky top-0 z-40 transition-all duration-300',
        scrolled
          ? 'bg-navy/97 backdrop-blur-sm shadow-nav'
          : 'bg-navy'
      )}>
        <div className="site-container-wide">
          <div className="flex items-center justify-between h-16 lg:h-18">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 flex-shrink-0">
              <img src={logo} alt="MTC Logo"
                className="w-11 h-11 object-contain bg-white rounded-full p-0.5" />
              <div className="hidden sm:block">
                <div className="text-white font-display font-600 text-base leading-tight">
                  Muhanga Technical Center
                </div>
                <div className="text-gold text-xs font-medium tracking-wide">MTC — Rwanda</div>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {NAV.map(item => (
                item.children ? (
                  <div key={item.label} className="relative group">
                    <button className="pub-nav-link flex items-center gap-1">
                      {item.label} <ChevronDown size={13} className="opacity-70" />
                    </button>
                    <DropdownMenu items={item.children} />
                  </div>
                ) : (
                  <NavLink key={item.label} to={item.to} end={item.to === '/'}
                    className={({ isActive }) =>
                      clsx('pub-nav-link', isActive && 'text-gold')
                    }>
                    {item.label}
                  </NavLink>
                )
              ))}
            </nav>

            {/* CTA + mobile toggle */}
            <div className="flex items-center gap-3">
              <Link to="/admissions"
                className="hidden md:inline-flex btn-gold text-xs px-4 py-2">
                Apply Now
              </Link>
              <button onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden text-white p-1">
                {mobileOpen ? <X size={24}/> : <Menu size={24}/>}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile menu ── */}
        {mobileOpen && (
          <div className="lg:hidden bg-navy-dark border-t border-white/10 max-h-[80vh] overflow-y-auto">
            {NAV.map(item => (
              <div key={item.label}>
                {item.children ? (
                  <>
                    <button
                      onClick={() => setMobileExpand(mobileExpand === item.label ? null : item.label)}
                      className="w-full flex items-center justify-between px-6 py-3.5 text-sm text-white/90 font-medium border-b border-white/5">
                      {item.label}
                      <ChevronDown size={14} className={clsx('transition-transform', mobileExpand === item.label && 'rotate-180')} />
                    </button>
                    {mobileExpand === item.label && (
                      <div className="bg-navy/60">
                        {item.children.map(child => (
                          <Link key={child.to} to={child.to}
                            onClick={() => setMobileOpen(false)}
                            className="block px-10 py-2.5 text-sm text-white/70 hover:text-white border-b border-white/5">
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link to={item.to} onClick={() => setMobileOpen(false)}
                    className="block px-6 py-3.5 text-sm text-white/90 font-medium hover:text-white border-b border-white/5">
                    {item.label}
                  </Link>
                )}
              </div>
            ))}
            <div className="p-4">
              <Link to="/admissions" onClick={() => setMobileOpen(false)}
                className="btn-gold w-full justify-center text-sm">
                Apply Now
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  )
}
