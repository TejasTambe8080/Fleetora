import React, { useState } from 'react';
import {
  Truck,
  ArrowRight,
  CheckCircle2,
  Mail,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Navigation
} from 'lucide-react';

const FAQS = [
  {
    q: 'How do drivers get their login account?',
    a: 'Only Business Owners can create driver accounts from the My Drivers page. Once created, Fleetora automatically emails the login ID and password invitation directly to the driver.'
  },
  {
    q: 'Do new Business Owners have to verify their email?',
    a: 'Yes. After registering a business account, a 6-digit verification code is sent to your email. You verify your email first before signing into the Owner Dashboard.'
  },
  {
    q: 'How does the Driver Camera Sobriety Check work?',
    a: 'From the Owner side, you click Ask Camera Check. The driver gets an alert, opens their mobile camera for a quick video scan, and AI checks face, eyes, and past history to show Sober or Not Fit to Drive.'
  },
  {
    q: 'How does the map handle low railway bridges or long trucks?',
    a: 'Every truck stores its height, length, width, and load weight. When you assign a trip, Fleetora checks road restrictions on OpenStreetMap and shows a bypass route if a bridge or turn is too small.'
  },
  {
    q: 'Can I put my own business logo and name on GST PDF bills?',
    a: 'Yes! Upload your Business Logo and enter your Company Name, GSTIN, and Address in Settings. Every PDF invoice and customer email will carry your business branding.'
  }
];

export default function LandingPage({ onGetStarted }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* 1. Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-lg shadow-xs">
              <Truck size={20} className="text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Fleet<span className="text-blue-600">ora</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-slate-900 transition">How It Works</a>
            <a href="#about" className="hover:text-slate-900 transition">About</a>
            <a href="#features" className="hover:text-slate-900 transition">Features</a>
            <a href="#faq" className="hover:text-slate-900 transition">FAQ</a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5">
            <button
              onClick={() => onGetStarted('login')}
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 transition"
            >
              Sign In
            </button>
            <button
              onClick={() => onGetStarted('register')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition flex items-center gap-1.5"
            >
              Register Business <ArrowRight size={15} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="sm:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 text-sm">
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">How It Works</a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">About</a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">Features</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">FAQ</a>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <button onClick={() => onGetStarted('login')} className="py-2.5 rounded-lg border border-slate-300 font-semibold text-slate-800">
                Sign In
              </button>
              <button onClick={() => onGetStarted('register')} className="py-2.5 rounded-lg bg-blue-600 text-white font-semibold">
                Register
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-semibold">
              <span>🚛</span> Smart Transport Business &amp; Driver Management Platform
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.13] tracking-tight">
              Run Your Trucks, Drivers, Trip Khata &amp; GST Bills in One Place
            </h1>

            <p className="text-slate-300 text-sm sm:text-lg leading-relaxed max-w-2xl">
              Invite your drivers by email, check safe routes for truck height and length on the map 🗺️, verify driver alertness on live camera 📸, approve finished trips ✅, and email branded PDF bills to customers 🧾.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                onClick={() => onGetStarted('register')}
                className="w-full sm:w-auto px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition"
              >
                Register Business Account <ArrowRight size={17} />
              </button>
              <button
                onClick={() => onGetStarted('login')}
                className="w-full sm:w-auto px-6 py-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 rounded-xl font-semibold text-sm transition text-center"
              >
                Owner / Driver Sign In
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-6 border-t border-slate-800 max-w-xl">
              <div>
                <p className="text-lg sm:text-2xl font-bold text-white">🗺️ Safe Map</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">Bridge Height &amp; Length Checks</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-emerald-400">📸 Camera AI</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">Driver Sober &amp; Alert Check</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-blue-400">🧾 PDF + Mail</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">Your Logo on GST Bills</p>
              </div>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Live Control View
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
                  Owner &rarr; Driver Connected
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                    <Navigation size={14} className="text-blue-400" /> MH14HV9090 &bull; Volvo Trailer
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                    🚧 Bypass Active
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Truck height is 4.2m. Low 3.8m railway underpass avoided automatically on OpenStreetMap.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-400" /> Driver Camera Result
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                    ✅ Sober &amp; Alert
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Driver checked via mobile camera. Face clear, 2 eyes open, ready for dispatch.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Trip Income 💵</span>
                  <p className="text-base font-bold text-emerald-400 mt-0.5">&#8377;25,000</p>
                </div>
                <div>
                  <span className="text-slate-400">Diesel + Toll ⛽</span>
                  <p className="text-base font-bold text-rose-400 mt-0.5">&#8377;4,150</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section id="how-it-works" className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">How It Works</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              4 Simple Steps from Owner Setup to Trip Payment
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {[
              {
                step: '01',
                emoji: '🏢',
                title: 'Verify Business & Add Fleet',
                desc: 'Register your business, verify your email, upload your company logo, add trucks, and invite drivers by email.'
              },
              {
                step: '02',
                emoji: '🗺️',
                title: 'Assign Trip & Check Road',
                desc: 'Pick your driver, truck, and customer. Fleetora checks railway bridge heights and draws a safe route on the map.'
              },
              {
                step: '03',
                emoji: '📸',
                title: 'Driver Camera & Approval',
                desc: 'Driver verifies sobriety on live camera, completes delivery, and submits the trip for your approval.'
              },
              {
                step: '04',
                emoji: '🧾',
                title: 'Khata & Branded PDF Bill',
                desc: 'Approve the trip, track diesel/toll expenses and driver earnings, and email a PDF bill with your logo.'
              }
            ].map((item) => (
              <div key={item.step} className="bg-white p-6 rounded-xl border border-slate-200 space-y-3 hover:shadow-sm transition">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded bg-blue-50 text-blue-700">
                    STEP {item.step}
                  </span>
                  <span className="text-2xl">{item.emoji}</span>
                </div>
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. About Section */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">About Fleetora</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Built Around Real Transport Owners &amp; Connected Drivers
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Most transport businesses run on paper diaries, phone calls, and separate billing tools. Fleetora brings your entire business under one verified Owner account—connecting your trucks, invited drivers, customers, trip expenses, and branded GST invoices.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                <span className="text-lg">🔐</span>
                <span className="font-semibold text-slate-800">Owner-Only Driver Invites</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                <span className="text-lg">✅</span>
                <span className="font-semibold text-slate-800">Owner Trip Completion Approval</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                <span className="text-lg">📒</span>
                <span className="font-semibold text-slate-800">Khatabook Cashflow &amp; Profit</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                <span className="text-lg">📱</span>
                <span className="font-semibold text-slate-800">100% Mobile Friendly UI</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                👔 Business Owner
              </span>
              <h3 className="font-bold text-slate-900 text-lg">Full Business Control</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-start gap-2"><CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" /> Add, edit, delete &amp; email-invite your own drivers</li>
                <li className="flex items-start gap-2"><CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" /> Manage existing &amp; new customers and trucks</li>
                <li className="flex items-start gap-2"><CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" /> Approve completed trips &amp; send branded PDF bills</li>
              </ul>
            </div>

            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900 text-white space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                🚚 Fleet Driver
              </span>
              <h3 className="font-bold text-lg">Simple Driver App</h3>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-start gap-2"><CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" /> Log in directly using credentials sent by your Owner</li>
                <li className="flex items-start gap-2"><CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" /> Open camera check &amp; see safe road height routes</li>
                <li className="flex items-start gap-2"><CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" /> View your completed trips &amp; total driver earnings</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Features Grid */}
      <section id="features" className="bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 w-full">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Key Features</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              Everything Built for Smooth Daily Dispatch
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[
              { emoji: '🗺️', title: 'Safe Truck Map (Height & Length)', desc: 'Checks truck height, length, width, and load weight against low railway underpasses and narrow roads.' },
              { emoji: '📸', title: 'Live Camera Safety AI', desc: 'Owner sends a check request; driver scans via webcam; AI checks face, eyes, expression, and past alerts.' },
              { emoji: '👨‍✈️', title: 'Driver Invite & Management', desc: 'Create, edit, or delete drivers under your business and email login credentials automatically.' },
              { emoji: '📒', title: 'Khatabook Trip & Party Ledger', desc: 'Track You Will Get, You Will Give, diesel/toll expenses, and per-trip profit in one place.' },
              { emoji: '🧾', title: 'Business Logo PDF Invoices', desc: 'Add your business logo, GSTIN, and name so every downloaded or emailed PDF bill looks official.' },
              { emoji: '🔔', title: 'Real-Time Alerts & Approvals', desc: 'Drivers submit finished trips for Owner approval; Owners approve to mark complete and credit earnings.' }
            ].map((f) => (
              <div key={f.title} className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-2.5">
                <div className="text-2xl">{f.emoji}</div>
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20 w-full">
        <div className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">FAQ</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-slate-900 hover:bg-slate-50 transition"
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp size={18} className="text-blue-600 shrink-0" /> : <ChevronDown size={18} className="text-slate-400 shrink-0" />}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20 w-full">
        <div className="bg-gradient-to-r from-blue-700 to-slate-900 rounded-2xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold">Ready to Manage Your Fleet Smarter? 🚛</h2>
            <p className="text-sm sm:text-base text-blue-100">
              Register your business account, verify your email, invite your drivers, and start dispatching safe trips today.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <button
              onClick={() => onGetStarted('register')}
              className="px-6 py-3.5 bg-white text-slate-900 hover:bg-slate-100 rounded-xl font-bold text-sm transition text-center"
            >
              Register Business Now
            </button>
            <button
              onClick={() => onGetStarted('login')}
              className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 border border-blue-400 text-white rounded-xl font-bold text-sm transition text-center"
            >
              Sign In (Owner / Driver)
            </button>
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-lg">
              <Truck size={18} className="text-blue-500" /> Fleetora
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Smart transport management with OpenStreetMap truck routing, live camera safety checks, Khatabook expense tracking, and branded PDF billing.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Platform</p>
            <ul className="space-y-1.5 text-xs">
              <li><a href="#how-it-works" className="hover:text-white">How It Works</a></li>
              <li><a href="#about" className="hover:text-white">About Fleetora</a></li>
              <li><a href="#features" className="hover:text-white">Features</a></li>
              <li><a href="#faq" className="hover:text-white">FAQ</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Portals</p>
            <ul className="space-y-1.5 text-xs">
              <li><button onClick={() => onGetStarted('register')} className="hover:text-white">Business Owner Registration</button></li>
              <li><button onClick={() => onGetStarted('login')} className="hover:text-white">Owner &amp; Driver Sign In</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Support &amp; Stack</p>
            <p className="text-xs">React, Node.js, MongoDB, FastAPI, OpenCV &amp; OpenStreetMap</p>
            <p className="text-xs flex items-center gap-1.5 text-slate-300 pt-1">
              <Mail size={13} /> tambetejas002@gmail.com
            </p>
          </div>
        </div>
        <div className="border-t border-slate-900 py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Fleetora Transport Suite. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
