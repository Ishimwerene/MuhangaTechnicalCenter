import { useState } from 'react'
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm]           = useState({ name: '', email: '', phone: '', subject: '', message: '' })

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  const handleSubmit = e => {
    e.preventDefault()
    // Will connect to backend API in production
    setSubmitted(true)
  }

  return (
    <div>
      <PublicNav />

      {/* Hero */}
      <section className="bg-navy py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative site-container max-w-2xl">
          <div className="w-12 h-1 bg-gold mb-6" />
          <h1 className="font-display text-4xl lg:text-5xl font-700 text-white leading-tight mb-4">Contact Us</h1>
          <p className="text-white/60 text-lg leading-relaxed">
            We welcome enquiries from prospective students, parents and partners.
            Our team will respond as soon as possible.
          </p>
        </div>
      </section>

      <section className="section bg-white">
        <div className="site-container">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">

            {/* Info */}
            <div className="lg:col-span-1">
              <div className="w-12 h-1 bg-gold mb-6" />
              <h2 className="font-display font-600 text-navy text-2xl mb-6">Get in Touch</h2>

              <div className="space-y-6">
                {[
                  {
                    icon: MapPin, title: 'Address',
                    lines: ['Muhanga District', 'Southern Province, Rwanda', '(Exact address: confirm with MTC)'],
                  },
                  {
                    icon: Phone, title: 'Telephone',
                    lines: ['To be confirmed by MTC management'],
                  },
                  {
                    icon: Mail, title: 'Email',
                    lines: ['info@muhanga.com'],
                  },
                  {
                    icon: Clock, title: 'Office Hours',
                    lines: ['Monday – Friday: 7:30am – 5:00pm', 'Saturday: 8:00am – 12:00pm', '(Confirm hours with MTC)'],
                  },
                ].map(({ icon: Icon, title, lines }) => (
                  <div key={title} className="flex gap-4">
                    <div className="w-10 h-10 bg-navy flex items-center justify-center flex-shrink-0">
                      <Icon size={18} className="text-gold" />
                    </div>
                    <div>
                      <div className="font-semibold text-navy text-sm mb-1">{title}</div>
                      {lines.map((l, i) => (
                        <div key={i} className="text-sm text-charcoal-muted leading-relaxed">{l}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Map placeholder */}
              <div className="mt-8 aspect-[4/3] bg-cream flex items-center justify-center">
                <div className="text-center px-4">
                  <MapPin size={28} className="mx-auto text-navy/20 mb-2" />
                  <span className="text-xs text-gray-400">
                    Interactive map will appear here once the official address is confirmed by MTC management.
                  </span>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-2">
              {submitted ? (
                <div className="h-full flex items-center justify-center py-20">
                  <div className="text-center">
                    <CheckCircle2 size={56} className="mx-auto text-green-500 mb-4" />
                    <h3 className="font-display font-600 text-navy text-2xl mb-2">Message Sent</h3>
                    <p className="text-charcoal-muted">
                      Thank you for contacting Muhanga Technical Center.
                      We will respond to your enquiry as soon as possible.
                    </p>
                    <button onClick={() => { setSubmitted(false); setForm({ name:'', email:'', phone:'', subject:'', message:'' }) }}
                      className="btn-navy mt-6">Send Another Message</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-12 h-1 bg-gold mb-6" />
                  <h2 className="font-display font-600 text-navy text-2xl mb-6">Send a Message</h2>
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                          Full Name *
                        </label>
                        <input name="name" required value={form.name} onChange={handleChange}
                          className="input-field" placeholder="Your full name" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                          Email Address *
                        </label>
                        <input name="email" type="email" required value={form.email} onChange={handleChange}
                          className="input-field" placeholder="your@email.com" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                          Phone Number
                        </label>
                        <input name="phone" value={form.phone} onChange={handleChange}
                          className="input-field" placeholder="+250 7XX XXX XXX" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                          Subject *
                        </label>
                        <select name="subject" required value={form.subject} onChange={handleChange} className="input-field">
                          <option value="">Select a subject</option>
                          <option>Admission Enquiry</option>
                          <option>Programme Information</option>
                          <option>Boarding Information</option>
                          <option>Fees and Payments</option>
                          <option>General Enquiry</option>
                          <option>Other</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                        Message *
                      </label>
                      <textarea name="message" required rows={6} value={form.message} onChange={handleChange}
                        className="input-field resize-none"
                        placeholder="Write your message here…" />
                    </div>
                    <button type="submit" className="btn-navy group">
                      <Send size={15} /> Send Message
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
