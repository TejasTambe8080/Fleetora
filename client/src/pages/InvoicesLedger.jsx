import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import InvoicePrintModal from '../components/InvoicePrintModal';
import { FileText, Printer, IndianRupee, Trash2, Download, Mail, AlertCircle } from 'lucide-react';

export default function InvoicesLedger() {
  const [invoices, setInvoices] = useState([]);
  const [parties, setParties] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [payingInvoice, setPayingInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('UPI');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    invoiceType: 'Sales',
    partyId: '',
    vehicleId: '',
    description: '',
    quantity: '',
    unit: 'Tons',
    rate: '',
    gstPercent: 18,
    paidAmount: '',
    deliveryAddress: ''
  });

  const loadData = async () => {
    try {
      setError('');
      const [invRes, partyRes, vehRes] = await Promise.all([
        nodeApi.get('/invoices'),
        nodeApi.get('/parties'),
        nodeApi.get('/vehicles')
      ]);
      setInvoices(Array.isArray(invRes.data) ? invRes.data : []);
      setParties(Array.isArray(partyRes.data) ? partyRes.data : []);
      setVehicles(Array.isArray(vehRes.data) ? vehRes.data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load bills and parties.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await nodeApi.post('/invoices', {
        invoiceType: form.invoiceType,
        partyId: form.partyId,
        vehicleId: form.vehicleId || undefined,
        items: [{
          description: form.description,
          quantity: Number(form.quantity),
          unit: form.unit || 'Tons',
          rate: Number(form.rate)
        }],
        gstPercent: Number(form.gstPercent) || 0,
        paidAmount: Number(form.paidAmount) || 0,
        deliveryAddress: form.deliveryAddress || undefined
      });
      setForm({
        invoiceType: 'Sales',
        partyId: '',
        vehicleId: '',
        description: '',
        quantity: '',
        unit: 'Tons',
        rate: '',
        gstPercent: 18,
        paidAmount: '',
        deliveryAddress: ''
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create bill.');
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payingInvoice) return;
    setError('');
    try {
      await nodeApi.post(`/invoices/${payingInvoice._id}/payments`, {
        amount: Number(payAmount),
        mode: payMode
      });
      setPayingInvoice(null);
      setPayAmount('');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save payment.');
    }
  };

  const handleQuickPdf = async (inv) => {
    try {
      const response = await nodeApi.get(`/invoices/${inv._id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Fleetora-${inv.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to download PDF.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await nodeApi.delete(`/invoices/${id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete bill.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
        <h2 className="text-base sm:text-lg font-bold mb-1 flex items-center gap-2 text-slate-900">
          <FileText size={18} className="text-blue-600" /> Tax Invoice Generator 🧾
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Generates a GST bill with your Business Name &amp; Logo, downloadable as PDF and ready to email to the customer.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-sm">
          <div>
            <label className="text-xs font-semibold text-slate-600">Invoice Type</label>
            <select className="border p-2.5 rounded-lg bg-white w-full mt-1" value={form.invoiceType} onChange={(e) => setForm({ ...form, invoiceType: e.target.value })}>
              <option value="Sales">Sales Invoice (To Customer)</option>
              <option value="Purchase">Purchase Bill (From Supplier)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Select Customer / Supplier *</label>
            <select required className="border p-2.5 rounded-lg bg-white w-full mt-1" value={form.partyId} onChange={(e) => setForm({ ...form, partyId: e.target.value })}>
              <option value="">-- Choose Party --</option>
              {parties.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.partyType})</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Truck Used (Optional)</label>
            <select className="border p-2.5 rounded-lg bg-white w-full mt-1" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              <option value="">-- Select Truck --</option>
              {vehicles.map((v) => <option key={v._id} value={v._id}>{v.registrationNumber} ({v.modelName})</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Material / Service Description *</label>
            <input required placeholder="e.g. Red Clay Bricks / Freight" className="border p-2.5 rounded-lg w-full mt-1" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Quantity *</label>
            <input type="number" min="0.1" step="any" required placeholder="e.g. 10" className="border p-2.5 rounded-lg w-full mt-1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Unit</label>
            <input placeholder="e.g. Tons, Trips, Bags" className="border p-2.5 rounded-lg w-full mt-1" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Rate per Unit (₹) *</label>
            <input type="number" min="0" step="any" required placeholder="e.g. 2500" className="border p-2.5 rounded-lg w-full mt-1" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">GST Rate (%)</label>
            <input type="number" min="0" max="28" placeholder="e.g. 18" className="border p-2.5 rounded-lg w-full mt-1" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Amount Paid Now (₹)</label>
            <input type="number" min="0" placeholder="e.g. 5000 (or 0 if unpaid)" className="border p-2.5 rounded-lg w-full mt-1" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-600">Delivery / Site Address (Optional)</label>
            <input placeholder="Leave blank to use Customer's saved address" className="border p-2.5 rounded-lg w-full mt-1" value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} />
          </div>

          <div className="flex items-end">
            <button className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-bold hover:bg-blue-700 transition">
              Create Tax Invoice
            </button>
          </div>
        </form>
      </div>

      {payingInvoice && (
        <form onSubmit={handleRecordPayment} className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-emerald-900">Record Payment for {payingInvoice.invoiceNumber}</p>
            <p className="text-emerald-700">Party: {payingInvoice.party?.name} &bull; Due: ₹{payingInvoice.balanceDue.toLocaleString('en-IN')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min="1"
              max={payingInvoice.balanceDue}
              required
              placeholder="Amount (₹)"
              className="border bg-white rounded-lg px-3 py-2 w-28 sm:w-32"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
            <select className="border bg-white rounded-lg px-3 py-2" value={payMode} onChange={(e) => setPayMode(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="NEFT/RTGS">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700">Save</button>
            <button type="button" onClick={() => setPayingInvoice(null)} className="px-3 py-2 border bg-white rounded-lg text-slate-600">Cancel</button>
          </div>
        </form>
      )}

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="p-4 border-b font-bold text-slate-900 text-sm">All Bills, PDF Downloads &amp; Customer Emails</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Bill #</th>
              <th className="p-3.5">Customer / Supplier</th>
              <th className="p-3.5">Payment Risk</th>
              <th className="p-3.5 text-right">Total</th>
              <th className="p-3.5 text-right">Balance Due</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv._id} className="border-t hover:bg-slate-50/70">
                <td className="p-3.5 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                <td className="p-3.5">
                  <p className="font-semibold text-slate-900">{inv.party?.name}</p>
                  {inv.party?.email && <p className="text-xs text-slate-400">{inv.party.email}</p>}
                </td>
                <td className="p-3.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    inv.aiRiskAssessment?.riskLevel === 'High' ? 'bg-rose-100 text-rose-700'
                      : inv.aiRiskAssessment?.riskLevel === 'Medium' ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {inv.aiRiskAssessment?.riskLevel || 'Low'}
                  </span>
                </td>
                <td className="p-3.5 text-right font-semibold">₹{(inv.grandTotal || 0).toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right font-bold text-rose-600">₹{(inv.balanceDue || 0).toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    {inv.balanceDue > 0 && (
                      <button
                        onClick={() => { setPayingInvoice(inv); setPayAmount(String(inv.balanceDue)); }}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-emerald-700"
                      >
                        <IndianRupee size={12} /> Pay
                      </button>
                    )}
                    <button
                      onClick={() => handleQuickPdf(inv)}
                      className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-slate-800"
                    >
                      <Download size={12} /> PDF
                    </button>
                    <button
                      onClick={() => setSelectedInvoice(inv)}
                      className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-blue-100"
                    >
                      <Mail size={12} /> <Printer size={12} /> View / Send
                    </button>
                    <button onClick={() => handleDelete(inv._id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {invoices.map((inv) => (
          <div key={inv._id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono font-bold text-blue-700">{inv.invoiceNumber}</p>
                <p className="font-bold text-sm text-slate-900">{inv.party?.name}</p>
                {inv.party?.email && <p className="text-slate-400">{inv.party.email}</p>}
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-semibold ${
                inv.aiRiskAssessment?.riskLevel === 'High' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}>
                Risk: {inv.aiRiskAssessment?.riskLevel || 'Low'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border">
              <div><span className="text-slate-500">Total Bill</span><p className="font-bold text-slate-900">₹{(inv.grandTotal || 0).toLocaleString('en-IN')}</p></div>
              <div><span className="text-slate-500">Balance Due</span><p className="font-bold text-rose-600">₹{(inv.balanceDue || 0).toLocaleString('en-IN')}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              {inv.balanceDue > 0 && (
                <button
                  onClick={() => { setPayingInvoice(inv); setPayAmount(String(inv.balanceDue)); }}
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold flex items-center gap-1"
                >
                  <IndianRupee size={12} /> Pay
                </button>
              )}
              <button onClick={() => handleQuickPdf(inv)} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold flex items-center gap-1">
                <Download size={12} /> PDF
              </button>
              <button onClick={() => setSelectedInvoice(inv)} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg font-semibold flex items-center gap-1">
                <Mail size={12} /> Send / Print
              </button>
              <button onClick={() => handleDelete(inv._id)} className="ml-auto p-1.5 text-rose-600 bg-rose-50 rounded-lg">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <InvoicePrintModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
