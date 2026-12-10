import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { BookOpen, ArrowDownLeft, ArrowUpRight, Plus, IndianRupee, AlertCircle, Fuel } from 'lucide-react';

export default function KhatabookLedger({ userRole = 'owner' }) {
  const [trips, setTrips] = useState([]);
  const [parties, setParties] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [expenseForm, setExpenseForm] = useState({ category: 'Diesel', amount: '', note: '' });
  const [collectForm, setCollectForm] = useState({ tripId: '', amount: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      setError('');
      const tripReq = nodeApi.get('/trips');
      const partyReq = userRole === 'owner' ? nodeApi.get('/parties') : Promise.resolve({ data: [] });
      const [tRes, pRes] = await Promise.all([tripReq, partyReq]);
      setTrips(tRes.data);
      setParties(pRes.data);
      if (tRes.data.length > 0 && !selectedTripId) {
        setSelectedTripId(tRes.data[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load Khatabook ledger.');
    }
  };

  useEffect(() => {
    loadData();
  }, [userRole]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!selectedTripId) return;
    setError('');
    setSuccess('');
    try {
      await nodeApi.post(`/trips/${selectedTripId}/expenses`, {
        category: expenseForm.category,
        amount: Number(expenseForm.amount),
        note: expenseForm.note
      });
      setExpenseForm({ category: 'Diesel', amount: '', note: '' });
      setSuccess('Trip expense recorded in Khatabook.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record expense.');
    }
  };

  const handleCollectPayment = async (e) => {
    e.preventDefault();
    if (!collectForm.tripId) return;
    setError('');
    setSuccess('');
    try {
      await nodeApi.post(`/trips/${collectForm.tripId}/payments`, {
        amount: Number(collectForm.amount)
      });
      setCollectForm({ tripId: '', amount: '' });
      setSuccess('Freight earning payment recorded.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record payment.');
    }
  };

  const youWillGet = parties
    .filter((p) => p.partyType === 'Customer')
    .reduce((sum, p) => sum + p.pendingBalance, 0);

  const youWillGive = parties
    .filter((p) => p.partyType === 'Supplier')
    .reduce((sum, p) => sum + p.pendingBalance, 0);

  const totalTripEarnings = trips.reduce((sum, t) => sum + (t.financials?.freightRevenue || 0), 0);
  const totalTripCollected = trips.reduce((sum, t) => sum + (t.financials?.paymentReceived || 0), 0);
  const totalLoggedExpenses = trips.reduce((sum, t) => sum + (t.financials?.loggedExpensesTotal || 0), 0);
  const netTripProfit = totalTripEarnings - totalLoggedExpenses;

  const selectedTrip = trips.find((t) => t._id === selectedTripId);

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          {success}
        </div>
      )}

      {/* Khatabook Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {userRole === 'owner' && (
          <>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
                <ArrowDownLeft size={14} className="text-emerald-600" /> You Will Get (Customers)
              </p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1.5">₹{youWillGet.toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
                <ArrowUpRight size={14} className="text-rose-600" /> You Will Give (Suppliers)
              </p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1.5">₹{youWillGive.toLocaleString('en-IN')}</p>
            </div>
          </>
        )}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold uppercase text-slate-500">Trip Freight Earnings</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">₹{totalTripEarnings.toLocaleString('en-IN')}</p>
          <p className="text-xs text-emerald-600 mt-1">Collected: ₹{totalTripCollected.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-bold uppercase text-slate-500">Trip Expenses & Net Margin</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1.5">₹{totalLoggedExpenses.toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-600 mt-1">Net Margin: <b className="text-emerald-700">₹{netTripProfit.toLocaleString('en-IN')}</b></p>
        </div>
      </div>

      {/* Log Expense Form + Selected Trip Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus size={18} className="text-blue-600" /> Log Trip Expense (Khatabook Entry)
          </h2>
          <form onSubmit={handleAddExpense} className="space-y-3 text-sm">
            <div>
              <label className="text-xs font-semibold text-slate-500">Select Trip</label>
              <select
                required
                className="w-full border rounded-lg p-2.5 mt-1 bg-white"
                value={selectedTripId}
                onChange={(e) => setSelectedTripId(e.target.value)}
              >
                <option value="">-- Choose Trip --</option>
                {trips.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.tripCode} — {t.origin?.name} → {t.destination?.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-slate-500">Category</label>
                <select
                  className="w-full border rounded-lg p-2.5 mt-1 bg-white"
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                >
                  <option value="Diesel">Diesel</option>
                  <option value="Toll">Toll</option>
                  <option value="Driver Bata">Driver Bata</option>
                  <option value="Loading/Unloading">Loading / Unloading</option>
                  <option value="Maintenance">Repair / Maintenance</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="e.g. 1200"
                  className="w-full border rounded-lg p-2.5 mt-1"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Note / Receipt Details</label>
              <input
                placeholder="e.g. NH-65 Pump / Toll Plaza"
                className="w-full border rounded-lg p-2.5 mt-1"
                value={expenseForm.note}
                onChange={(e) => setExpenseForm({ ...expenseForm, note: e.target.value })}
              />
            </div>
            <button className="w-full bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-lg font-semibold transition">
              Add Expense (Debit)
            </button>
          </form>

          {userRole === 'owner' && collectForm.tripId && (
            <form onSubmit={handleCollectPayment} className="pt-4 border-t space-y-2.5 text-xs">
              <p className="font-bold text-emerald-800">Record Trip Freight Receipt</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Received ₹"
                  className="border rounded-lg px-3 py-2 flex-1"
                  value={collectForm.amount}
                  onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })}
                />
                <button className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold">Save</button>
                <button type="button" onClick={() => setCollectForm({ tripId: '', amount: '' })} className="px-3 py-2 border rounded-lg">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Selected Trip Expense Register */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b bg-slate-50 flex flex-wrap justify-between items-center gap-2">
            <span className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <BookOpen size={16} className="text-blue-600" />
              {selectedTrip ? `Trip Khata: ${selectedTrip.tripCode}` : 'Trip Expense & Earning Register'}
            </span>
            {selectedTrip && (
              <span className="text-xs text-slate-600">
                Freight: <b>₹{(selectedTrip.financials?.freightRevenue || 0).toLocaleString('en-IN')}</b> | Logged Expenses:{' '}
                <b className="text-rose-600">₹{(selectedTrip.financials?.loggedExpensesTotal || 0).toLocaleString('en-IN')}</b> | Net:{' '}
                <b className="text-emerald-700">
                  ₹{((selectedTrip.financials?.freightRevenue || 0) - (selectedTrip.financials?.loggedExpensesTotal || 0)).toLocaleString('en-IN')}
                </b>
              </span>
            )}
          </div>

          <div className="p-4 flex-1 space-y-2.5 overflow-y-auto max-h-80">
            {!selectedTrip || !selectedTrip.expenses || selectedTrip.expenses.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No expenses logged for this trip yet.</p>
            ) : (
              selectedTrip.expenses.map((exp, idx) => (
                <div key={exp._id || idx} className="p-3 rounded-lg border border-slate-100 bg-slate-50 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2.5">
                    <Fuel size={15} className="text-rose-500 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">{exp.category}</p>
                      <p className="text-slate-500">{exp.note || 'Trip expense'} &bull; Added by {exp.addedByName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-rose-600">- ₹{exp.amount.toLocaleString('en-IN')}</p>
                    <p className="text-[10px] text-slate-400">{new Date(exp.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* All Trips Profit & Expense Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="p-4 border-b font-bold text-slate-900 text-sm">All Trips — Income vs Expenses</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Trip</th>
              <th className="p-3.5">Vehicle / Driver</th>
              <th className="p-3.5 text-right">Freight Earning</th>
              <th className="p-3.5 text-right">Collected</th>
              <th className="p-3.5 text-right">Logged Expenses</th>
              <th className="p-3.5 text-right">Net Profit</th>
              {userRole === 'owner' && <th className="p-3.5 text-right">Collect</th>}
            </tr>
          </thead>
          <tbody>
            {trips.map((t) => {
              const earn = t.financials?.freightRevenue || 0;
              const rec = t.financials?.paymentReceived || 0;
              const exp = t.financials?.loggedExpensesTotal || 0;
              const net = earn - exp;
              return (
                <tr key={t._id} onClick={() => setSelectedTripId(t._id)} className="border-t hover:bg-slate-50 cursor-pointer">
                  <td className="p-3.5 font-mono font-bold text-blue-700">{t.tripCode}</td>
                  <td className="p-3.5 text-xs">
                    <p className="font-semibold text-slate-800">{t.vehicle?.registrationNumber}</p>
                    <p className="text-slate-500">{t.driverName}</p>
                  </td>
                  <td className="p-3.5 text-right font-semibold">₹{earn.toLocaleString('en-IN')}</td>
                  <td className="p-3.5 text-right text-emerald-600">₹{rec.toLocaleString('en-IN')}</td>
                  <td className="p-3.5 text-right text-rose-600 font-semibold">₹{exp.toLocaleString('en-IN')}</td>
                  <td className="p-3.5 text-right font-bold text-slate-900">₹{net.toLocaleString('en-IN')}</td>
                  {userRole === 'owner' && (
                    <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      {earn > rec && (
                        <button
                          onClick={() => setCollectForm({ tripId: t._id, amount: String(earn - rec) })}
                          className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <IndianRupee size={12} /> Collect
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Trip Ledger Cards */}
      <div className="md:hidden space-y-3">
        {trips.map((t) => {
          const earn = t.financials?.freightRevenue || 0;
          const rec = t.financials?.paymentReceived || 0;
          const exp = t.financials?.loggedExpensesTotal || 0;
          const net = earn - exp;
          return (
            <div
              key={t._id}
              onClick={() => setSelectedTripId(t._id)}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2.5 text-xs"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-mono font-bold text-blue-700">{t.tripCode}</p>
                  <p className="font-bold text-slate-900">{t.vehicle?.registrationNumber} &bull; {t.driverName}</p>
                </div>
                {userRole === 'owner' && earn > rec && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCollectForm({ tripId: t._id, amount: String(earn - rec) });
                    }}
                    className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-semibold inline-flex items-center gap-1"
                  >
                    <IndianRupee size={12} /> Collect
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-lg border">
                <div><span className="text-slate-500">Earning</span><p className="font-bold">₹{earn.toLocaleString('en-IN')}</p></div>
                <div><span className="text-slate-500">Expense</span><p className="font-bold text-rose-600">₹{exp.toLocaleString('en-IN')}</p></div>
                <div><span className="text-slate-500">Profit</span><p className="font-bold text-emerald-700">₹{net.toLocaleString('en-IN')}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
