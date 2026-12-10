import React, { useState, useEffect, useCallback } from 'react';
import { nodeApi } from './services/api';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Vehicles from './pages/Vehicles';
import Parties from './pages/Parties';
import DriversManagement from './pages/DriversManagement';
import InvoicesLedger from './pages/InvoicesLedger';
import RoutePlanner from './pages/RoutePlanner';
import DriverPortal from './pages/DriverPortal';
import DriverSafetyCheck from './pages/DriverSafetyCheck';
import AIInsights from './pages/AIInsights';
import KhatabookLedger from './pages/KhatabookLedger';
import SettingsPage from './pages/SettingsPage';
import TelemetryMap from './components/TelemetryMap';
import AIEvalLab from './components/AIEvalLab';
import NotificationBell from './components/NotificationBell';
import {
  LayoutDashboard,
  Truck,
  Users,
  UserPlus,
  FileText,
  MapPin,
  BrainCircuit,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  Navigation,
  BookOpen,
  Settings,
  Camera,
  Menu,
  X,
  BarChart3,
  Phone,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeft,
  PanelLeftClose
} from 'lucide-react';

const DEFAULT_SUMMARY = {
  totalVehicles: 0,
  totalDrivers: 0,
  totalCustomers: 0,
  totalSuppliers: 0,
  activeTrips: 0,
  pendingApprovals: 0,
  completedTrips: 0,
  safetyAlerts: 0,
  totalRevenue: 0,
  totalReceivables: 0,
  totalPayables: 0,
  khatabook: {
    youWillGet: 0,
    youWillGive: 0,
    totalTripEarnings: 0,
    totalTripCollected: 0,
    totalTripExpenses: 0,
    netTripProfit: 0
  },
  aiExecutiveBrief: '',
  geminiEnabled: false,
  vehicles: [],
  drivers: [],
  customers: [],
  suppliers: [],
  recentTrips: []
};

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('fleetora_user') || 'null');
    } catch {
      localStorage.removeItem('fleetora_user');
      return null;
    }
  });
  const [view, setView] = useState(user ? 'app' : 'landing');
  const [authMode, setAuthMode] = useState('login');
  const [tabHistory, setTabHistory] = useState(['dashboard']);
  const activeTab = tabHistory[tabHistory.length - 1] || 'dashboard';

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [actionMsg, setActionMsg] = useState('');
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);

  const navigateTo = (tabId) => {
    setTabHistory((prev) => (prev[prev.length - 1] === tabId ? prev : [...prev, tabId]));
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const goBack = () => {
    setTabHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['dashboard']));
  };

  const loadSummary = useCallback(async () => {
    if (!user || user.role !== 'owner' || activeTab !== 'dashboard') return;
    try {
      const res = await nodeApi.get('/dashboard/summary');
      const d = res.data || {};
      let vehiclesList = Array.isArray(d.vehicles) ? d.vehicles : null;
      let driversList = Array.isArray(d.drivers) ? d.drivers : null;
      let customersList = Array.isArray(d.customers) ? d.customers : null;

      if (!vehiclesList || !driversList || !customersList) {
        const [vRes, dRes, cRes] = await Promise.all([
          vehiclesList ? Promise.resolve({ data: vehiclesList }) : nodeApi.get('/vehicles').catch(() => ({ data: [] })),
          driversList ? Promise.resolve({ data: driversList }) : nodeApi.get('/drivers').catch(() => ({ data: [] })),
          customersList ? Promise.resolve({ data: customersList }) : nodeApi.get('/parties?partyType=Customer').catch(() => ({ data: [] }))
        ]);
        vehiclesList = vRes.data || [];
        driversList = dRes.data || [];
        customersList = cRes.data || [];
      }

      setSummary({
        ...DEFAULT_SUMMARY,
        ...d,
        vehicles: vehiclesList,
        drivers: driversList,
        customers: customersList,
        recentTrips: Array.isArray(d.recentTrips) ? d.recentTrips : [],
        totalDrivers: d.totalDrivers ?? driversList.length,
        totalVehicles: d.totalVehicles ?? vehiclesList.length,
        totalCustomers: d.totalCustomers ?? customersList.length,
        khatabook: {
          ...DEFAULT_SUMMARY.khatabook,
          ...(d.khatabook || {}),
          youWillGet: d.khatabook?.youWillGet ?? d.totalReceivables ?? 0,
          youWillGive: d.khatabook?.youWillGive ?? d.totalPayables ?? 0
        }
      });
    } catch {
      // Keep safe defaults
    }
  }, [user, activeTab]);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setView('auth');
    };
    window.addEventListener('fleetora:unauthorized', onUnauthorized);
    return () => window.removeEventListener('fleetora:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleLogout = () => {
    localStorage.removeItem('fleetora_token');
    localStorage.removeItem('fleetora_user');
    setUser(null);
    setTabHistory(['dashboard']);
    setView('landing');
  };

  const handleRequestCamera = async (tripId) => {
    setActionMsg('');
    try {
      const { data } = await nodeApi.post(`/trips/${tripId}/request-camera`);
      setActionMsg(data.message || 'Camera check request sent to driver.');
      loadSummary();
    } catch (err) {
      setActionMsg(err.response?.data?.error || 'Could not send request.');
    }
  };

  const handleApproveTrip = async (tripId) => {
    setActionMsg('');
    try {
      const { data } = await nodeApi.post(`/trips/${tripId}/approve`);
      setActionMsg(`Trip ${data.tripCode} approved & completed!`);
      loadSummary();
    } catch (err) {
      setActionMsg(err.response?.data?.error || 'Could not approve trip.');
    }
  };

  if (!user && view === 'landing') {
    return (
      <LandingPage
        onGetStarted={(selectedMode) => {
          setAuthMode(selectedMode);
          setView('auth');
        }}
      />
    );
  }

  if (!user || view === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onBack={() => setView('landing')}
        onAuthSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setTabHistory(['dashboard']);
          setView('app');
        }}
      />
    );
  }

  const ownerNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'drivers', label: 'My Drivers (Invite/CRUD)', icon: UserPlus },
    { id: 'safety', label: 'Driver Camera Check', icon: Camera },
    { id: 'routes', label: 'Assign Trip & Map Route', icon: MapPin },
    { id: 'khatabook', label: 'Khata & Trip Expenses', icon: BookOpen },
    { id: 'invoices', label: 'Bills, PDF & Email', icon: FileText },
    { id: 'parties', label: 'Customers & Suppliers', icon: Users },
    { id: 'vehicles', label: 'My Trucks & Vehicles', icon: Truck },
    { id: 'telemetry', label: 'Live Truck Location', icon: Navigation },
    { id: 'ai', label: 'AI Tools & Datasets', icon: BrainCircuit },
    { id: 'evaluation', label: 'Model Accuracy Report', icon: BarChart3 },
    { id: 'settings', label: 'Business & Settings', icon: Settings }
  ];

  const driverNavItems = [
    { id: 'dashboard', label: 'My Trips & Camera Check', icon: Camera },
    { id: 'khatabook', label: 'My Trip Expenses', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const navItems = user.role === 'owner' ? ownerNavItems : driverNavItems;
  const currentTabTitle = navItems.find((i) => i.id === activeTab)?.label || 'Workspace';

  const recentTrips = summary.recentTrips || [];
  const driversList = summary.drivers || [];
  const vehiclesList = summary.vehicles || [];
  const customersList = summary.customers || [];
  const suppliersList = summary.suppliers || [];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden no-print"
        />
      )}

      {/* Toggleable Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-slate-900 text-slate-100 flex flex-col shrink-0 transition-all duration-200 overflow-hidden no-print ${
          sidebarOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full lg:w-0'
        }`}
      >
        <div className="w-64 flex flex-col h-full">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {user.businessLogo ? (
                <img src={user.businessLogo} alt="Logo" className="w-8 h-8 rounded-lg object-contain bg-white p-0.5" />
              ) : (
                <div className="bg-blue-600 p-2 rounded-lg">
                  <Truck size={18} className="text-white" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-base font-extrabold tracking-tight text-white truncate">Fleetora</h1>
                <p className="text-[11px] text-slate-400 truncate">
                  {user.companyName || (user.role === 'owner' ? 'Owner Workspace' : 'Driver Portal')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Close Sidebar"
            >
              <X size={17} />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition text-left ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-800 space-y-3">
            <div className="text-xs">
              <p className="font-bold text-white truncate">{user.name}</p>
              <p className="text-slate-400 truncate">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white rounded-lg text-xs font-semibold transition"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 no-print sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0"
              title={sidebarOpen ? 'Hide Sidebar' : 'Open Sidebar'}
            >
              {sidebarOpen ? <PanelLeftClose size={18} /> : <Menu size={18} />}
            </button>

            {(activeTab !== 'dashboard' || tabHistory.length > 1) && (
              <button
                type="button"
                onClick={goBack}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 shrink-0"
                title="Go Back"
              >
                <ArrowLeft size={14} /> <span className="hidden sm:inline">Back</span>
              </button>
            )}

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">{currentTabTitle}</h2>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                {user.companyName || 'Fleetora Transport'} &bull; {user.role === 'owner' ? 'Business Owner' : `Driver (${user.licenseNumber || 'Verified'})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <NotificationBell
              onNavigate={(tab) => {
                if (user.role === 'owner') navigateTo(tab);
                else navigateTo('dashboard');
              }}
            />
            <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
              {user.name} &bull; <span className="uppercase text-blue-600 ml-1">{user.role}</span>
            </span>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
          {user.role === 'driver' ? (
            <>
              {activeTab === 'dashboard' && <DriverPortal user={user} />}
              {activeTab === 'khatabook' && <KhatabookLedger userRole="driver" />}
              {activeTab === 'settings' && <SettingsPage user={user} onUserUpdated={setUser} />}
            </>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  {summary.aiExecutiveBrief && (
                    <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 text-sm border border-slate-800">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                          {summary.geminiEnabled ? 'Gemini Smart Summary' : 'Daily Business Summary'}
                        </span>
                        <p className="text-slate-200 text-xs sm:text-sm">{summary.aiExecutiveBrief}</p>
                      </div>
                      <button
                        onClick={() => navigateTo('settings')}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                      >
                        Business &amp; Logo
                      </button>
                    </div>
                  )}

                  {actionMsg && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
                      {actionMsg}
                    </div>
                  )}

                  {/* Account & Khatabook Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 uppercase font-bold flex items-center gap-1">
                        <ArrowDownLeft size={14} className="text-emerald-600" /> You Will Get (Customers)
                      </p>
                      <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                        ₹{(summary.khatabook?.youWillGet || 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Total Billed: ₹{(summary.totalRevenue || 0).toLocaleString('en-IN')}</p>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 uppercase font-bold flex items-center gap-1">
                        <ArrowUpRight size={14} className="text-rose-600" /> You Will Give (Suppliers)
                      </p>
                      <p className="text-2xl font-extrabold text-rose-600 mt-1">
                        ₹{(summary.khatabook?.youWillGive || 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Trip Expenses: ₹{(summary.khatabook?.totalTripExpenses || 0).toLocaleString('en-IN')}</p>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 uppercase font-bold">Trip Income &amp; Profit</p>
                      <p className="text-2xl font-extrabold text-slate-900 mt-1">
                        ₹{(summary.khatabook?.totalTripEarnings || 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-emerald-600 mt-1 font-semibold">
                        Profit Left: ₹{(summary.khatabook?.netTripProfit || 0).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 uppercase font-bold">Trips &amp; Approvals</p>
                      <p className="text-2xl font-extrabold text-blue-600 mt-1">
                        {summary.activeTrips || 0} Active <span className="text-sm text-slate-500">/ {summary.completedTrips || 0} Done</span>
                      </p>
                      <p className="text-xs text-amber-600 mt-1 font-semibold">
                        {summary.pendingApprovals || 0} Pending Approval &bull; {summary.safetyAlerts || 0} Safety Alert(s)
                      </p>
                    </div>
                  </div>

                  {/* Recent Trips + Owner Approvals + Driver Camera Results */}
                  <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                      <div>
                        <h3 className="font-bold text-slate-900">Recent Trips, Camera Results &amp; Approvals</h3>
                        <p className="text-xs text-slate-500">Ask drivers to open camera or approve finished deliveries</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => navigateTo('safety')}
                          className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                        >
                          📸 Driver Safety Tab
                        </button>
                        <button
                          onClick={() => navigateTo('routes')}
                          className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
                        >
                          + Give Trip to Driver
                        </button>
                      </div>
                    </div>

                    {recentTrips.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No trips yet. Click <b>Give Trip to Driver</b> to assign a truck and route.
                      </p>
                    ) : (
                      <div className="space-y-3 text-sm">
                        {recentTrips.map((t) => (
                          <div key={t._id} className="p-4 border border-slate-200 rounded-xl flex flex-wrap justify-between items-center gap-3">
                            <div>
                              <span className="font-mono font-bold text-blue-700">{t.tripCode}</span> &bull; Driver:{' '}
                              <b>{t.driverName}</b> ({t.vehicle?.registrationNumber})
                              <p className="text-xs text-slate-500 mt-0.5">
                                {t.origin?.name} &rarr; {t.destination?.name} ({t.distanceKm} km) &bull; Earning: ₹{(t.financials?.freightRevenue || 0).toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {t.sobrietyCheck?.status === 'Sober' && (
                                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold flex items-center gap-1">
                                  <ShieldCheck size={14} /> Sober ({Math.round((t.sobrietyCheck.confidence || 0) * 100)}%)
                                </span>
                              )}
                              {t.sobrietyCheck?.status === 'Drunk' && (
                                <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-1">
                                  <ShieldAlert size={14} /> Drunk / Not Fit
                                </span>
                              )}
                              {(!t.sobrietyCheck || t.sobrietyCheck.status === 'Pending') && (
                                <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
                                  {t.cameraRequest?.pending ? 'Camera Requested' : 'Waiting for Camera'}
                                </span>
                              )}
                              {t.status === 'Pending-Approval' && (
                                <button
                                  type="button"
                                  onClick={() => handleApproveTrip(t._id)}
                                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                                >
                                  ✅ Approve Trip
                                </button>
                              )}
                              {t.status !== 'Delivered' && t.status !== 'Pending-Approval' && (
                                <button
                                  type="button"
                                  onClick={() => handleRequestCamera(t._id)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1"
                                >
                                  <Camera size={12} /> Ask Camera Check
                                </button>
                              )}
                              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold">{t.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Drivers, Vehicles, Customers & Suppliers Overview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                          <UserPlus size={16} className="text-blue-600" /> Drivers ({summary.totalDrivers || driversList.length})
                        </h3>
                        <button onClick={() => navigateTo('drivers')} className="text-xs font-semibold text-blue-600 hover:underline">
                          + Add / Edit
                        </button>
                      </div>
                      {driversList.length === 0 ? (
                        <p className="text-xs text-slate-500">No drivers invited yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {driversList.map((d) => (
                            <div key={d._id} className="py-2 flex justify-between items-center gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 truncate">{d.name}</p>
                                <p className="text-slate-500 truncate">{d.email}</p>
                              </div>
                              <span className="text-slate-600 flex items-center gap-1 font-medium shrink-0">
                                <Phone size={11} className="text-slate-400" /> {d.phone}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                          <Truck size={16} className="text-blue-600" /> Vehicles ({summary.totalVehicles || vehiclesList.length})
                        </h3>
                        <button onClick={() => navigateTo('vehicles')} className="text-xs font-semibold text-blue-600 hover:underline">
                          + Manage
                        </button>
                      </div>
                      {vehiclesList.length === 0 ? (
                        <p className="text-xs text-slate-500">No vehicles added yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {vehiclesList.map((v) => (
                            <div key={v._id} className="py-2 flex justify-between items-center gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 truncate">
                                  <span className="font-mono text-blue-700">{v.registrationNumber}</span> &bull; {v.modelName}
                                </p>
                                <p className="text-slate-500">
                                  H:{v.dimensions?.heightMeters}m &bull; L:{v.dimensions?.lengthMeters}m &bull; {v.weightSpecs?.maxPayloadTons}T
                                </p>
                              </div>
                              <span className={`px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                                v.status === 'Available' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                              }`}>
                                {v.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                          <Users size={16} className="text-blue-600" /> Customers (Drop) ({summary.totalCustomers || customersList.length})
                        </h3>
                        <button onClick={() => navigateTo('parties')} className="text-xs font-semibold text-blue-600 hover:underline">
                          + Add
                        </button>
                      </div>
                      {customersList.length === 0 ? (
                        <p className="text-xs text-slate-500">No customers added yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {customersList.map((c) => (
                            <div key={c._id} className="py-2 flex justify-between items-center gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 truncate">{c.name}</p>
                                <p className="text-slate-500 truncate">{c.phone}</p>
                              </div>
                              <span className="font-bold text-emerald-700 shrink-0">
                                Get: ₹{(c.pendingBalance || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                          <Users size={16} className="text-amber-600" /> Suppliers (Pickup) ({summary.totalSuppliers || suppliersList.length})
                        </h3>
                        <button onClick={() => navigateTo('parties')} className="text-xs font-semibold text-blue-600 hover:underline">
                          + Add
                        </button>
                      </div>
                      {suppliersList.length === 0 ? (
                        <p className="text-xs text-slate-500">No suppliers added yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {suppliersList.map((s) => (
                            <div key={s._id} className="py-2 flex justify-between items-center gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 truncate">{s.name}</p>
                                <p className="text-slate-500 truncate">{s.phone}</p>
                              </div>
                              <span className="font-bold text-rose-600 shrink-0">
                                Pay: ₹{(s.pendingBalance || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'drivers' && <DriversManagement />}
              {activeTab === 'safety' && <DriverSafetyCheck />}
              {activeTab === 'routes' && <RoutePlanner onNavigate={navigateTo} />}
              {activeTab === 'khatabook' && <KhatabookLedger userRole="owner" />}
              {activeTab === 'invoices' && <InvoicesLedger />}
              {activeTab === 'parties' && <Parties />}
              {activeTab === 'vehicles' && <Vehicles />}
              {activeTab === 'telemetry' && <TelemetryMap />}
              {activeTab === 'ai' && <AIInsights />}
              {activeTab === 'evaluation' && <AIEvalLab />}
              {activeTab === 'settings' && <SettingsPage user={user} onUserUpdated={setUser} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
