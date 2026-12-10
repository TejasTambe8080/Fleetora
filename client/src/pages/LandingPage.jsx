import React, { useState } from 'react';
import {
  Truck,
  MapPin,
  FileText,
  Camera,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Bell,
  Users,
  Navigation,
  Mail,
  Menu,
  X,
  ShieldCheck
} from 'lucide-react';

export default function LandingPage({ onGetStarted }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Sticky Responsive Navbar */}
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

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition">Features</a>
            <a href="#how-it-works" className="hover:text-slate-900 transition">How It Works</a>
            <a href="#portals" className="hover:text-slate-900 transition">Owner &amp; Driver App</a>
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
              Get Started <ArrowRight size={15} />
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

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 text-sm">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">How It Works</a>
            <a href="#portals" onClick={() => setMobileMenuOpen(false)} className="block font-medium text-slate-700 py-1">Owner &amp; Driver App</a>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => onGetStarted('login')}
                className="py-2.5 rounded-lg border border-slate-300 font-semibold text-slate-800"
              >
                Sign In
              </button>
              <button
                onClick={() => onGetStarted('register')}
                className="py-2.5 rounded-lg bg-blue-600 text-white font-semibold"
              >
                Create Account
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Broad Hero Section */}
      <section className="bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold">
              <ShieldCheck size={14} /> Built for Transport Owners, Dispatchers &amp; Truck Drivers
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.14] tracking-tight">
              Manage Your Trucks, Drivers, Trip Khata &amp; GST Bills in One Place
            </h1>

            <p className="text-slate-300 text-sm sm:text-lg leading-relaxed max-w-2xl">
              Give trips to your drivers, check safe routes for truck height and length on the map, verify that drivers are sober and alert using their phone camera, record diesel and toll expenses like Khatabook, and email PDF bills to customers.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                onClick={() => onGetStarted('register')}
                className="w-full sm:w-auto px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition"
              >
                Create Free Account <ArrowRight size={17} />
              </button>
              <button
                onClick={() => onGetStarted('login')}
                className="w-full sm:w-auto px-6 py-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 rounded-xl font-semibold text-sm transition text-center"
              >
                Sign In with Demo Account
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-6 border-t border-slate-800 max-w-xl">
              <div>
                <p className="text-lg sm:text-2xl font-bold text-white">Safe Map</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">Bridge Height &amp; Length Checks</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-emerald-400">Camera AI</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">Driver Sober &amp; Alert Check</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-blue-400">PDF + Mail</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">GST Bills &amp; Khata Ledger</p>
              </div>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Live Daily Operations
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
                  Owner &amp; Driver Connected
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                    <Navigation size={14} className="text-blue-400" /> MH14HV9090 &bull; Volvo Trailer
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                    Bypass Route Active
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Truck height is 4.2m. Low 3.8m railway underpass avoided automatically on OpenStreetMap.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                    <Camera size={14} className="text-emerald-400" /> Driver Camera Result
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                    Fit to Drive &bull; Sober
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Driver opened camera on mobile. Face clear, 2 eyes open, alert expression (94% confidence).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Trip Income</span>
                  <p className="text-base font-bold text-emerald-400 mt-0.5">&#8377;25,000</p>
                </div>
                <div>
                  <span className="text-slate-400">Diesel + Toll Spent</span>
                  <p className="text-base font-bold text-rose-400 mt-0.5">&#8377;4,150</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simple Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 w-full">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Everything You Need</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            Simple Tools for Everyday Transport Business Work
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            No confusing menus. Track every truck, driver, trip expense, and customer payment from phone or laptop.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <MapPin size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Safe Truck Routes on Map</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Checks your truck&apos;s height, length, width, and load weight so drivers avoid low railway bridges and narrow city turns.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Camera size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Driver Camera Safety Check</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Owner sends a camera check request; Driver records a quick video on their phone; AI checks if they are sober or sleepy before the trip starts.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Khatabook Trip &amp; Party Ledger</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              See &quot;You Will Get&quot; from customers, &quot;You Will Give&quot; to suppliers, and log trip diesel, toll, and driver bata expenses to know real profit.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText size={20} />
            </div>
            <h3 className="font-bold text-slate-900">GST PDF Bills &amp; Email</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Create clean GST bills in seconds, download A4 PDF copies, record partial payments, and email the bill directly to your customer.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Bell size={20} />
            </div>
            <h3 className="font-bold text-slate-900">Instant Trip &amp; Safety Alerts</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Drivers get alerts for new trips and camera checks. Owners get instant updates when a trip starts, finishes, or a driver fails a safety check.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition space-y-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Users size={20} />
            </div>
            <h3 className="font-bold text-slate-900">All Fleet Records in One Place</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              View all your trucks, registered drivers, recent trips, fuel predictions, and customer payment risk from one dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">How It Works</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              4 Simple Steps from Trip Start to Payment
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {[
              {
                step: '01',
                title: 'Add Trucks & Customers',
                desc: 'Save each truck with its height, length, and max load, plus your customer and material supplier details.'
              },
              {
                step: '02',
                title: 'Give Trip & Check Road',
                desc: 'Pick a driver and truck. Fleetora checks for low bridges or road limits and draws the safe route on the map.'
              },
              {
                step: '03',
                title: 'Driver Opens Camera',
                desc: 'Driver gets an alert, opens their camera for a quick video check, and the AI sends the Sober/Alert result to you.'
              },
              {
                step: '04',
                title: 'Track Khata & Send Bill',
                desc: 'Log diesel and toll expenses, mark delivery complete, and download or email the PDF bill to the customer.'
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

      {/* Owner vs Driver Portal Cards */}
      <section id="portals" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
              For Business Owners
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">Control Trips, Accounts &amp; Bills</h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" /> See recent trips, drivers list, and trucks on your home dashboard</li>
              <li className="flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" /> Ask any driver for a live camera check and view Sober/Drunk result</li>
              <li className="flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" /> Manage Khatabook trip expenses, download PDF bills, and email customers</li>
            </ul>
            <button
              onClick={() => onGetStarted('register')}
              className="w-full sm:w-auto mt-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition"
            >
              Start as Owner
            </button>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-slate-900 text-white space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
              For Truck Drivers
            </span>
            <h3 className="text-xl sm:text-2xl font-bold">See Route, Road Warnings &amp; Camera Check</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" /> View your assigned truck height/length and road bridge warnings on the map</li>
              <li className="flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" /> Open mobile camera for a quick video check before starting the trip</li>
              <li className="flex items-start gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" /> Add diesel/toll expenses, share live GPS, and mark delivery finished</li>
            </ul>
            <button
              onClick={() => onGetStarted('login')}
              className="w-full sm:w-auto mt-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition"
            >
              Sign In as Driver
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-lg">
              <Truck size={18} className="text-blue-500" /> Fleetora
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Smart transport management app with OpenStreetMap truck routing, live camera safety checks, Khatabook expense tracking, and PDF GST billing.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Features</p>
            <ul className="space-y-1.5 text-xs">
              <li><a href="#features" className="hover:text-white">Truck Route &amp; Height Map</a></li>
              <li><a href="#features" className="hover:text-white">Driver Camera Safety AI</a></li>
              <li><a href="#features" className="hover:text-white">Khatabook Trip Expenses</a></li>
              <li><a href="#features" className="hover:text-white">PDF &amp; Email Bills</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Quick Access</p>
            <ul className="space-y-1.5 text-xs">
              <li><button onClick={() => onGetStarted('login')} className="hover:text-white">Owner Login</button></li>
              <li><button onClick={() => onGetStarted('login')} className="hover:text-white">Driver Login</button></li>
              <li><button onClick={() => onGetStarted('register')} className="hover:text-white">Create Account</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Contact &amp; Tech</p>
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
