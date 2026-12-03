import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Download, Calendar, FileText, HelpCircle } from 'lucide-react'
import PublicNav from '@/components/public/PublicNav'
import PublicFooter from '@/components/public/PublicFooter'

const STEPS = [
  { step: '01', title: 'Review Entry Requirements', desc: 'Check the admission requirements for your chosen programme and level. Ensure you have the necessary educational qualifications.' },
  { step: '02', title: 'Obtain Application Form',   desc: 'Collect an application form from the MTC Admissions Office, or download the form from this page when available.' },
  { step: '03', title: 'Prepare Documents',         desc: 'Gather certified copies of your academic certificates, national ID or birth certificate, and passport photographs.' },
  { step: '04', title: 'Submit Application',        desc: 'Submit your completed application form with all required documents to the MTC Admissions Office before the deadline.' },
  { step: '05', title: 'Selection & Interview',     desc: 'Shortlisted applicants will be contacted for assessment or interview. Results will be communicated by the school.' },
  { step: '06', title: 'Enrolment & Registration',  desc: 'Successful applicants complete registration, pay fees and receive their class and boarding assignments.' },
]

export default function AdmissionsPage() {
  return (
    <div>
      <PublicNav />

      {/* Hero */}
      <section className="bg-navy py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative site-container max-w-2xl">
          <div className="w-12 h-1 bg-gold mb-6" />
          <h1 className="font-display text-4xl lg:text-5xl font-700 text-white leading-tight mb-4">Admissions</h1>
          <p className="text-white/60 text-lg leading-relaxed">
            Join Muhanga Technical Center and begin your journey toward a skilled and
            rewarding professional career.
          </p>
        </div>
      </section>

      {/* Requirements */}
      <section className="section bg-white">
        <div className="site-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            <div>
              <div className="w-12 h-1 bg-gold mb-5" />
              <h2 className="section-title">Entry Requirements</h2>
              <p className="body-md mb-6 text-charcoal-muted">
                General requirements are listed below. Specific requirements vary by programme and level.
                Contact the Admissions Office for programme-specific guidance.
              </p>
              <ul className="space-y-3 mb-6">
                {[
                  'Completed primary or secondary education certificate (depending on the level applying for)',
                  'Minimum academic qualifications as specified per programme',
                  'Certified copy of national identity card or birth certificate',
                  'Two recent passport-sized photographs',
                  'Completed application form',
                  'Medical fitness certificate (boarding students)',
                ].map((req, i) => (
                  <li key={i} className="flex gap-3 text-sm text-charcoal-muted">
                    <CheckCircle2 size={16} className="text-gold flex-shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
              <div className="bg-amber-50 border-l-4 border-gold p-4 text-sm text-amber-800 italic">
                Exact entry qualification requirements, fees and intake dates will be published
                after confirmation from MTC management.
              </div>
            </div>

            <div className="space-y-5">
              {/* Important dates */}
              <div className="bg-cream p-6">
                <div className="flex items-center gap-3 mb-5">
                  <Calendar size={20} className="text-navy" />
                  <h3 className="font-display font-600 text-navy text-xl">Important Dates</h3>
                </div>
                <ul className="space-y-3">
                  {[
                    { event: 'Application Period Opens',  date: 'To be confirmed by MTC' },
                    { event: 'Application Deadline',      date: 'To be confirmed by MTC' },
                    { event: 'Selection Results',         date: 'To be confirmed by MTC' },
                    { event: 'Registration & Enrolment',  date: 'To be confirmed by MTC' },
                    { event: 'Academic Year Start',       date: 'To be confirmed by MTC' },
                  ].map((d, i) => (
                    <li key={i} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-0 text-sm">
                      <span className="font-medium text-charcoal">{d.event}</span>
                      <span className="text-charcoal-muted text-xs">{d.date}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Download */}
              <div className="border-2 border-dashed border-gray-200 p-6 text-center">
                <FileText size={32} className="mx-auto text-navy/30 mb-3" />
                <div className="font-semibold text-navy mb-1">Application Form</div>
                <p className="text-sm text-charcoal-muted mb-4">
                  Download the official MTC application form here when available.
                </p>
                <button disabled
                  className="btn-navy opacity-40 cursor-not-allowed">
                  <Download size={15} /> Download Form (Coming Soon)
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Application Steps */}
      <section className="section bg-cream">
        <div className="site-container">
          <div className="text-center mb-12">
            <div className="w-12 h-1 bg-gold mx-auto mb-5" />
            <h2 className="section-title mx-auto">How to Apply</h2>
            <p className="section-subtitle mx-auto text-center">Follow these steps to complete your application to MTC.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {STEPS.map(s => (
              <div key={s.step} className="bg-white p-6">
                <div className="font-display text-5xl font-700 text-navy/10 leading-none mb-4">{s.step}</div>
                <h3 className="font-display font-600 text-navy text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-charcoal-muted leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section bg-white">
        <div className="site-container max-w-3xl mx-auto">
          <div className="mb-10">
            <div className="w-12 h-1 bg-gold mb-5" />
            <h2 className="section-title">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-4">
            {[
              { q: 'What programmes does MTC offer?', a: 'MTC offers technical programmes in Software Development, Networking & IT, Building Construction, Automobile Technology, Food & Beverage Operations, Culinary Arts, Masonry and Hairdressing at various levels from L1 to L5.' },
              { q: 'Is MTC a boarding school?',       a: 'Yes. MTC is a private boarding Technical Secondary School. Boarding facilities are available for enrolled students.' },
              { q: 'Where is MTC located?',           a: 'MTC is located in Muhanga District, Southern Province, Rwanda. Exact location details will be confirmed and published by MTC management.' },
              { q: 'How do I contact the Admissions Office?', a: 'Please use the contact form on our Contact page or visit the school directly. Phone and email details will be published after confirmation from MTC management.' },
            ].map((f, i) => (
              <div key={i} className="border border-gray-100 p-5">
                <div className="flex gap-3">
                  <HelpCircle size={18} className="text-gold flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-navy mb-2">{f.q}</div>
                    <p className="text-sm text-charcoal-muted leading-relaxed">{f.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-sm bg-gold">
        <div className="site-container flex flex-col md:flex-row items-center justify-between gap-5">
          <div>
            <h3 className="font-display font-600 text-white text-2xl">Still Have Questions?</h3>
            <p className="text-white/80 text-sm mt-1">Our admissions team is ready to help you.</p>
          </div>
          <Link to="/contact" className="btn-white group">
            Contact Admissions <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
