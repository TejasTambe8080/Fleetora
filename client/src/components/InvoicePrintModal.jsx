import React, { useState, useEffect } from 'react';
import { nodeApi } from '../services/api';
import { Printer, X, QrCode, Download, Mail, CheckCircle2, AlertCircle } from 'lucide-react';

export default function InvoicePrintModal({ invoice, onClose }) {
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (invoice) {
      setToEmail(invoice.party?.email || '');
      setSubject(`Fleetora Tax Invoice ${invoice.invoiceNumber} — ₹${invoice.grandTotal.toLocaleString('en-IN')}`);
      setMessage(
        `Dear ${invoice.party?.name || 'Customer'}, please find attached your GST Tax Invoice (${invoice.invoiceNumber}) for ₹${invoice.grandTotal.toLocaleString('en-IN')}. Balance Due: ₹${invoice.balanceDue.toLocaleString('en-IN')}.`
      );
      setShowEmailForm(false);
      setFeedback(null);
    }
  }, [invoice]);

  if (!invoice) return null;

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setFeedback(null);
    try {
      const response = await nodeApi.get(`/invoices/${invoice._id}/pdf`, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `Fleetora-${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      setFeedback({ type: 'success', text: `Downloaded Fleetora-${invoice.invoiceNumber}.pdf` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to generate PDF invoice.' });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    setSendingEmail(true);
    setFeedback(null);
    try {
      const { data } = await nodeApi.post(`/invoices/${invoice._id}/send-email`, {
        toEmail,
        subject,
        message
      });
      setFeedback({
        type: 'success',
        text: data.message
      });
      setShowEmailForm(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to send invoice email.'
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const ownerBiz = invoice.owner || {};
  const bizName = ownerBiz.companyName || 'FLEETORA LOGISTICS & TRADERS';
  const bizAddress = ownerBiz.businessAddress || 'Pune-Nashik Highway, Pimpri, Pune, Maharashtra - 411018';
  const bizGstin = ownerBiz.businessGstin || '27AABCF1429B1Z5';
  const bizPhone = ownerBiz.businessPhone || ownerBiz.phone || '+91 98220 11223';

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl my-8">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4 no-print">
          <div>
            <h3 className="font-bold text-lg text-slate-900">Fleetora GST Tax Invoice</h3>
            <p className="text-xs text-slate-500">Print physical copy, download PDF, or email directly to customer</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 transition"
            >
              <Download size={14} /> {downloadingPdf ? 'Generating...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={() => setShowEmailForm((s) => !s)}
              className="flex items-center gap-1.5 bg-emerald-600 text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-emerald-700 transition"
            >
              <Mail size={14} /> Email Customer
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-indigo-600 text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-indigo-700 transition"
            >
              <Printer size={14} /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-3 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 no-print ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            <span>{feedback.text}</span>
          </div>
        )}

        {showEmailForm && (
          <form onSubmit={handleSendEmail} className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs no-print">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-800">Send PDF Invoice via Email</p>
              <button type="button" onClick={() => setShowEmailForm(false)} className="text-slate-400 hover:text-slate-600">
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600">Customer Email</label>
                <input
                  type="email"
                  required
                  placeholder="customer@company.in"
                  className="mt-1 w-full border rounded-lg px-3 py-2 bg-white"
                  value={toEmail}
                  onChange={(e) => setToEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Email Subject</label>
                <input
                  type="text"
                  required
                  className="mt-1 w-full border rounded-lg px-3 py-2 bg-white"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-600">Message</label>
              <textarea
                rows={2}
                className="mt-1 w-full border rounded-lg px-3 py-2 bg-white"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={sendingEmail}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition"
            >
              {sendingEmail ? 'Sending PDF...' : 'Send Invoice PDF Now'}
            </button>
          </form>
        )}

        <div className="mt-4 border p-6 rounded-xl bg-white text-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b pb-4">
            <div className="flex items-start gap-3">
              {ownerBiz.businessLogo && (
                <img src={ownerBiz.businessLogo} alt={bizName} className="w-14 h-14 object-contain rounded-lg border bg-white p-1 shrink-0" />
              )}
              <div>
                <h1 className="text-xl font-extrabold text-blue-700 uppercase">{bizName}</h1>
                <p className="text-xs text-slate-500">{bizAddress}</p>
                <p className="text-xs text-slate-500">GSTIN: {bizGstin} | Phone: {bizPhone}</p>
              </div>
            </div>
            <div className="sm:text-right">
              <span className="px-2.5 py-1 bg-slate-100 font-mono font-bold rounded text-xs">
                {invoice.invoiceNumber}
              </span>
              <p className="text-xs text-slate-500 mt-1">Date: {new Date(invoice.createdAt).toLocaleDateString('en-IN')}</p>
              <p className="text-xs font-semibold text-blue-600 mt-0.5">{invoice.invoiceType} Tax Invoice</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4 bg-slate-50 p-3.5 rounded-lg">
            <div>
              <p className="text-xs uppercase font-bold text-slate-400">Billed To ({invoice.party?.partyType})</p>
              <p className="font-bold text-slate-800">{invoice.party?.name}</p>
              <p className="text-xs text-slate-600">{invoice.deliveryAddress || invoice.party?.address}</p>
              <p className="text-xs text-slate-600">Phone: {invoice.party?.phone}</p>
              {invoice.party?.email && <p className="text-xs text-slate-600">Email: {invoice.party.email}</p>}
              {invoice.party?.gstin && <p className="text-xs text-slate-600">GSTIN: {invoice.party.gstin}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-xs uppercase font-bold text-slate-400">Dispatch & Payment Info</p>
              <p className="text-xs text-slate-700">Vehicle: <b>{invoice.vehicle?.registrationNumber || 'Direct'}</b></p>
              <p className="text-xs text-slate-700 mt-1">Status: <b className="underline">{invoice.paymentStatus}</b></p>
              <p className="text-xs text-slate-700 mt-1">AI Risk: <b>{invoice.aiRiskAssessment?.riskLevel || 'Low'}</b></p>
            </div>
          </div>

          <table className="w-full text-left border-collapse my-4">
            <thead>
              <tr className="border-b-2 border-slate-300 text-xs uppercase text-slate-600">
                <th className="py-2">Material / Freight Description</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate (₹)</th>
                <th className="py-2 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-200">
                  <td className="py-2 font-medium">{item.description}</td>
                  <td className="py-2 text-right">{item.quantity} {item.unit}</td>
                  <td className="py-2 text-right">₹{item.rate.toLocaleString('en-IN')}</td>
                  <td className="py-2 text-right font-semibold">₹{item.amount.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-end gap-4">
            <div className="flex items-center gap-2.5 text-xs text-slate-500 border p-2.5 rounded-lg">
              <QrCode size={38} className="text-slate-800" />
              <div>
                <p className="font-bold text-slate-700">Weighbridge & UPI Digital Pass</p>
                <p>Ref: {invoice.invoiceNumber}</p>
              </div>
            </div>
            <div className="w-64 space-y-1 text-xs">
              <div className="flex justify-between"><span>Subtotal:</span><span>₹{invoice.subTotal.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>GST ({invoice.gstPercent}%):</span><span>₹{invoice.gstAmount.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between font-bold text-sm border-t pt-1"><span>Grand Total:</span><span>₹{invoice.grandTotal.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between text-emerald-700"><span>Paid Amount:</span><span>₹{invoice.paidAmount.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between text-rose-600 font-bold"><span>Balance Due:</span><span>₹{invoice.balanceDue.toLocaleString('en-IN')}</span></div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t flex justify-between text-xs text-slate-500">
            <p>Customer / Site Receiver Signature</p>
            <p>Authorized Signatory — {bizName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
