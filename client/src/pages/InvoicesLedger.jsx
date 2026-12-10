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
    description: 'Red Clay Bricks',
    quantity: 10,
    unit: 'Tons',
    rate: 2500,
    gstPercent: 18,
    paidAmount: 10000
  });

  const loadData = async () => {
    try {
      setError('');
      const [invRes, partyRes, vehRes] = await Promise.all([
        nodeApi.get('/invoices'),
        nodeApi.get('/parties'),
        nodeApi.get('/vehicles')
      ]);
      setInvoices(invRes.data);
      setParties(partyRes.data);
      setVehicles(vehRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load invoices and parties.');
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
        items: [{ description: form.description, quantity: Number(form.quantity), unit: form.unit, rate: Number(form.rate) }],
        gstPercent: Number(form.gstPercent),
        paidAmount: Number(form.paidAmount)
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create invoice.');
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
      setError(err.response?.data?.error || 'Failed to record payment.');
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
      setError(err.response?.data?.error || 'Failed to delete invoice.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border shadow-sm">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <FileText size={18} className="text-indigo-600" /> Generate GST Tax Invoice
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 md:grid-cols-4 gap-3.5 text-sm">
          <select className="border p-2.5 rounded-lg bg-white" value={form.invoiceType} onChange={(e) => setForm({ ...form, invoiceType: e.target.value })}>
            <option value="Sales">Sales Invoice (End Customer)</option>
            <option value="Purchase">Purchase Entry (Raw Material)</option>
          </select>
          <select required className="border p-2.5 rounded-lg bg-white" value={form.partyId} onChange={(e) => setForm({ ...form, partyId: e.target.value })}>
            <option value="">-- Select Party --</option>
            {parties.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.partyType})</option>)}
          </select>
          <select className="border p-2.5 rounded-lg bg-white" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
            <option value="">-- Select Vehicle (Optional) --</option>
            {vehicles.map((v) => <option key={v._id} value={v._id}>{v.registrationNumber}</option>)}
          </select>
          <input required placeholder="Material / Freight Description" className="border p-2.5 rounded-lg" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input type="number" min="0.1" step="any" required placeholder="Qty" className="border p-2.5 rounded-lg" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <input type="number" min="0" step="any" required placeholder="Rate (₹)" className="border p-2.5 rounded-lg" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
          <input type="number" min="0" placeholder="Paid Now (₹)" className="border p-2.5 rounded-lg" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} />
          <button className="bg-indigo-600 text-white py-2.5 rounded-lg font-bold hover:bg-indigo-700 transition">Create Invoice</button>
        </form>
      </div>

      {payingInvoice && (
        <form onSubmit={handleRecordPayment} className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-emerald-900">Record Payment for {payingInvoice.invoiceNumber}</p>
            <p className="text-emerald-700">Customer: {payingInvoice.party?.name} • Balance Due: ₹{payingInvoice.balanceDue.toLocaleString('en-IN')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min="1"
              max={payingInvoice.balanceDue}
              required
              placeholder="Amount (₹)"
              className="border bg-white rounded-lg px-3 py-2 w-32"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
            <select className="border bg-white rounded-lg px-3 py-2" value={payMode} onChange={(e) => setPayMode(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="NEFT/RTGS">NEFT / RTGS</option>
              <option value="Cash">Cash</option>
            </select>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700">Save Payment</button>
            <button type="button" onClick={() => setPayingInvoice(null)} className="px-3 py-2 border bg-white rounded-lg text-slate-600">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <div className="p-4 border-b font-bold text-slate-900">Invoice, PDF & Email Ledger</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Invoice #</th>
              <th className="p-3.5">Party</th>
              <th className="p-3.5">AI Credit Risk</th>
              <th className="p-3.5 text-right">Total</th>
              <th className="p-3.5 text-right">Due</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv._id} className="border-t hover:bg-slate-50/70">
                <td className="p-3.5 font-mono font-bold text-indigo-700">{inv.invoiceNumber}</td>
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
                <td className="p-3.5 text-right font-semibold">₹{inv.grandTotal.toLocaleString('en-IN')}</td>
                <td className="p-3.5 text-right font-bold text-rose-600">₹{inv.balanceDue.toLocaleString('en-IN')}</td>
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
                      className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-indigo-100"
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

      <InvoicePrintModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
