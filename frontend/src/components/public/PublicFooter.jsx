import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, Facebook, Twitter, Youtube, Instagram } from 'lucide-react'
import logo from '@/assets/mtc-logo.png'

const PROGRAMMES = [
  { label: 'Software Development',      to: '/academics#sod' },
  { label: 'Networking & Internet Tech.', to: '/academics#nit' },
  { label: 'Building Construction',     to: '/academics#bct' },
  { label: 'Automobile Technology',     to: '/academics#aut' },
  { label: 'Food & Beverage Ops.',      to: '/academics#fbo' },
  { label: 'Culinary Arts',             to: '/academics#ca' },
]

const QUICK = [
  { label: 'About MTC',      to: '/about' },
  { label: 'Admissions',     to: '/admissions' },
  { label: 'School Life',    to: '/school-life' },
  { label: 'News & Events',  to: '/news' },
  { label: 'Gallery',        to: '/gallery' },
  { label: 'Contact',        to: '/contact' },
  { label: 'Staff Login',    to: '/MTCstaff-login' },
]

export default function PublicFooter() {
  return (
    <footer className="bg-navy-dark text-white">

      {/* ── Main footer ── */}
      <div className="site-container py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">

          {/* Brand column */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-5">
              <img src={logo} alt="MTC Logo"
                className="w-14 h-14 object-contain bg-white rounded-full p-1" />
              <div>
                <div className="font-display font-600 text-base leading-tight">
                  Muhanga Technical Center
                </div>
                <div className="text-gold text-xs mt-0.5 font-medium">Rwanda</div>
              </div>
            </div>
            <p className="text-white/60 text-sm leading-relaxed mb-6">
              A private boarding Technical Secondary School providing quality TVET
              education in Muhanga District, Southern Province, Rwanda.
            </p>
            {/* Social */}
            <div className="flex gap-3">
              {[
                { Icon: Facebook,  href: '#' },
                { Icon: Twitter,   href: '#' },
                { Icon: Youtube,   href: '#' },
                { Icon: Instagram, href: '#' },
              ].map(({ Icon, href }, i) => (
                <a key={i} href={href}
                  className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center
                             text-white/60 hover:text-white hover:border-white/60 transition-colors">
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gold mb-5">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {QUICK.map(l => (
                <li key={l.to}>
                  <Link to={l.to}
                    className="text-sm text-white/60 hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Programmes */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gold mb-5">
              Programmes
            </h4>
            <ul className="space-y-2.5">
              {PROGRAMMES.map(p => (
                <li key={p.to}>
                  <Link to={p.to}
                    className="text-sm text-white/60 hover:text-white transition-colors">
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gold mb-5">
              Contact
            </h4>
            <ul className="space-y-4">
              <li className="flex gap-3">
                <MapPin size={15} className="text-gold flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white/60 leading-relaxed">
                  Muhanga District, Southern Province, Rwanda
                  <br />
                  <span className="text-white/40 text-xs italic">
                    Exact address: confirm with MTC management
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <Phone size={15} className="text-gold flex-shrink-0 mt-0.5" />
                <span className="text-sm text-white/60">
                  To be confirmed by MTC management
                </span>
              </li>
              <li className="flex gap-3">
                <Mail size={15} className="text-gold flex-shrink-0 mt-0.5" />
                <a href="mailto:info@muhanga.com"
                  className="text-sm text-white/60 hover:text-white transition-colors">
                  info@muhanga.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="border-t border-white/10">
        <div className="site-container py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} Muhanga Technical Center. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="text-xs text-white/40 hover:text-white/70 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/contact" className="text-xs text-white/40 hover:text-white/70 transition-colors">
              Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
