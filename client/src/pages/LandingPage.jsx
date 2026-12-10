import React from 'react';
import {
  Truck,
  ShieldCheck,
  MapPin,
  FileText,
  Camera,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Bell,
  Users,
  Navigation,
  Mail
} from 'lucide-react';

export default function LandingPage({ onGetStarted }) {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Truck size={20} className="text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Fleet<span className="text-blue-600">ora</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#modules" className="hover:text-slate-900 transition">Platform Modules</a>
            <a href="#how-it-works" className="hover:text-slate-900 transition">How It Works</a>
            <a href="#portals" className="hover:text-slate-900 transition">Owner & Driver Portals</a>
          </nav>

          <div className="flex items-center gap-3">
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
              Get Started <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Broad Hero Section */}
      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold">
              Heavy-Vehicle Fleet ERP &bull; OpenStreetMap HGV Routing &bull; Driver Safety AI
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.12] tracking-tight">
              Run Your Transport Fleet, Khata Ledger & Driver Safety in One System
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
              Fleetora connects business owners and truck drivers in real time—validating vehicle height, length, and payload on OpenStreetMap, verifying driver sobriety via live camera checks, tracking trip diesel & toll expenses like Khatabook, and emailing GST PDF invoices.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <button
                onClick={() => onGetStarted('register')}
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold text-sm flex items-center gap-2 shadow-lg shadow-blue-600/25 transition"
              >
                Create Owner or Driver Account <ArrowRight size={17} />
              </button>
              <button
                onClick={() => onGetStarted('login')}
                className="px-6 py-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 rounded-lg font-semibold text-sm transition"
              >
                Sign In with Demo Account
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-800 max-w-xl">
              <div>
                <p className="text-2xl font-bold text-white">OSM HGV</p>
                <p className="text-xs text-slate-400 mt-0.5">Height, Length & Axle Checks</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-400">Live Cam</p>
                <p className="text-xs text-slate-400 mt-0.5">Sobriety & Expression AI</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-400">PDF + Mail</p>
                <p className="text-xs text-slate-400 mt-0.5">GST Billing & Khata Sync</p>
              </div>
            </div>
          </div>

          {/* Right Operational Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Live Operations Control
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
                  Owner &rarr; Driver Sync
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Navigation size={14} className="text-blue-400" /> MH14HV9090 &bull; Volvo Trailer
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                    Bypass Active
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Height 4.2m / Length 11.5m cleared railway underpass bypass on OpenStreetMap corridor.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Camera size={14} className="text-emerald-400" /> Driver Camera Check
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                    Sober &bull; Alert
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Prediction sent to Owner Dashboard: Face OK, 2 eyes open, Alert expression (94% confidence).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Trip Freight Earning</span>
                  <p className="text-base font-bold text-emerald-400 mt-0.5">&#8377;25,000</p>
                </div>
                <div>
                  <span className="text-slate-400">Diesel + Toll Logged</span>
                  <p className="text-base font-bold text-rose-400 mt-0.5">&#8377;4,150</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Modules */}
      <section id="modules" className="max-w-7xl mx-auto px-6 py-20 w-full">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Platform Modules</p>
          <h2 className="text-3xl font-bold text-slate-900 mt-2">
            Built for Indian Fleet Owners, Dispatchers & Heavy Drivers
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            Every workflow from pre-trip safety checks to final PDF tax billing stays connected in one database.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <MapPin size={20} />
            </div>
            <h3 className="font-bold text-slate-900">HGV Height & Length OSM Routing</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Checks truck height, length, width, and payload weight against low-clearance underpasses and urban bridge limits, rendering safe bypass corridors on OpenStreetMap.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Camera size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Driver Camera & Behaviour AI</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Owner requests a live check; Driver opens their camera; OpenCV + Random Forest analyzes multi-frame video for sobriety, eye alertness, and facial expression before unlocking ignition.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Khatabook Trip & Party Ledger</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Track "You Will Get" customer dues, "You Will Give" supplier balances, and per-trip diesel, toll, and driver bata expenses against freight earnings.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText size={20} />
            </div>
            <h3 className="font-bold text-slate-900">GST PDF Invoices & Email Dispatch</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Generate itemized GST tax invoices, download clean A4 PDFs, record partial UPI/NEFT collections, and email bills directly to customers.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Bell size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Real-Time Dispatch Notifications</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Drivers receive instant task & camera verification alerts; Owners receive notifications on sobriety blocks, trip departures, and completed deliveries.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Users size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Complete Account Management</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Monitor registered vehicles, active drivers, recent trips, AI credit default risk, and optional Gemini CFO insights from a unified sidebar dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">How It Works</p>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              End-to-End Workflow from Dispatch to Settlement
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Register Fleet & Parties',
                desc: 'Add trucks with exact height, length, width, and payload capacity along with customers and raw material suppliers.'
              },
              {
                step: '02',
                title: 'Assign Task & OSM Route',
                desc: 'Select driver and vehicle; Fleetora checks road height/length restrictions, plots the safe OSM bypass, and notifies the driver.'
              },
              {
                step: '03',
                title: 'Driver Live Camera Check',
                desc: 'Driver opens their camera; AI evaluates face, eye alertness, expression, and sobriety, sending the prediction to the Owner.'
              },
              {
                step: '04',
                title: 'Khata, PDF & Email Bill',
                desc: 'Log diesel/toll trip expenses, mark delivery complete (notifying Owner), and send or download the GST PDF invoice.'
              }
            ].map((item) => (
              <div key={item.step} className="bg-white p-6 rounded-xl border border-slate-200 space-y-3">
                <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded bg-blue-50 text-blue-700">
                  STEP {item.step}
                </span>
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Role Portals */}
      <section id="portals" className="max-w-7xl mx-auto px-6 py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="p-8 rounded-2xl border border-slate-200 bg-white space-y-4">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
              Business Owner Workspace
            </span>
            <h3 className="text-2xl font-bold text-slate-900">Control Dispatch, Accounts & Billing</h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> View recent trips, registered drivers, and vehicle fleet on one dashboard</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Send live camera check requests & receive AI sobriety predictions</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Manage Khatabook trip expenses, freight earnings, PDF & email invoices</li>
            </ul>
            <button
              onClick={() => onGetStarted('register')}
              className="mt-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition"
            >
              Open Owner Portal
            </button>
          </div>

          <div className="p-8 rounded-2xl border border-slate-200 bg-slate-900 text-white space-y-4">
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
              Driver Field Portal
            </span>
            <h3 className="text-2xl font-bold">Assigned Vehicle, OSM Route & Camera Verification</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> See assigned vehicle height/length limits and road clearance warnings on OSM</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Complete live webcam sobriety & facial alertness check to unlock trip start</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Log road diesel/toll expenses, update GPS progress, and notify Owner on delivery</li>
            </ul>
            <button
              onClick={() => onGetStarted('login')}
              className="mt-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition"
            >
              Sign In as Driver
            </button>
          </div>
        </div>
      </section>

      {/* Comprehensive Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-lg">
              <Truck size={18} className="text-blue-500" /> Fleetora
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Full-stack heavy logistics ERP combining OpenStreetMap HGV clearance routing, OpenCV driver sobriety AI, Khatabook accounting, and GST PDF invoicing.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Core Modules</p>
            <ul className="space-y-1.5 text-xs">
              <li><a href="#modules" className="hover:text-white">HGV OSM Route Planner</a></li>
              <li><a href="#modules" className="hover:text-white">Driver Camera AI Interlock</a></li>
              <li><a href="#modules" className="hover:text-white">Khatabook Trip Ledger</a></li>
              <li><a href="#modules" className="hover:text-white">GST PDF & Email Billing</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Access Portals</p>
            <ul className="space-y-1.5 text-xs">
              <li><button onClick={() => onGetStarted('login')} className="hover:text-white">Business Owner Login</button></li>
              <li><button onClick={() => onGetStarted('login')} className="hover:text-white">Fleet Driver Login</button></li>
              <li><button onClick={() => onGetStarted('register')} className="hover:text-white">Register New Account</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Support & Stack</p>
            <p className="text-xs">MERN Stack + FastAPI + OpenCV + scikit-learn + Leaflet OSM</p>
            <p className="text-xs flex items-center gap-1.5 text-slate-300 pt-1">
              <Mail size={13} /> billing@fleetora.demo
            </p>
          </div>
        </div>
        <div className="border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Fleetora Logistics ERP. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
