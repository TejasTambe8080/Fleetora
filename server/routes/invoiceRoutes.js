const express = require('express');
const router = express.Router();
const axios = require('axios');
const Invoice = require('../models/Invoice');
const Party = require('../models/Party');
const Notification = require('../models/Notification');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { buildInvoicePdfBuffer } = require('../utils/invoicePdf');
const { sendInvoicePdfEmail, sendPaymentConfirmationEmail } = require('../utils/mailer');

const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// READ owner's invoices (includes Owner's business name & logo)
router.get('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const invoices = await Invoice.find({ owner: req.user._id })
      .populate('owner', 'name companyName businessAddress businessPhone businessGstin businessLogo phone')
      .populate('party', 'name partyType phone email gstin address')
      .populate('vehicle', 'registrationNumber modelName')
      .sort({ createdAt: -1 });
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE invoice + update Party Ledger + AI Credit Risk Score
router.post('/', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const { invoiceType, partyId, vehicleId, items, gstPercent = 18, paidAmount = 0, deliveryAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one invoice line item is required' });
    }

    const party = await Party.findOne({ _id: partyId, owner: req.user._id });
    if (!party) return res.status(404).json({ error: 'Party not found' });

    const computedItems = items.map((item) => {
      const qty = Number(item.quantity);
      const rate = Number(item.rate);
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(rate) || rate < 0) {
        throw new Error('Item quantity must be > 0 and rate must be >= 0');
      }
      return {
        description: String(item.description || 'Freight / Material').trim(),
        quantity: qty,
        unit: item.unit || 'Tons',
        rate,
        amount: Math.round(qty * rate * 100) / 100
      };
    });

    const parsedGst = Math.max(0, Number(gstPercent) || 0);
    const subTotal = computedItems.reduce((acc, i) => acc + i.amount, 0);
    const gstAmount = Math.round((subTotal * parsedGst) / 100);
    const grandTotal = subTotal + gstAmount;
    const paid = Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0));
    const balanceDue = Math.max(0, grandTotal - paid);

    let paymentStatus = 'Unpaid';
    if (balanceDue === 0) paymentStatus = 'Paid';
    else if (paid > 0) paymentStatus = 'Partial';

    let aiRiskAssessment = { riskLevel: 'Low', defaultProbability: 0.12 };
    try {
      const mlRes = await axios.post(`${AI_URL}/predict-payment-risk`, {
        avg_delay_days: party.avgPaymentDelayDays,
        invoice_amount: grandTotal,
        current_pending_balance: party.pendingBalance,
        order_count: party.orderCount
      });
      aiRiskAssessment = {
        riskLevel: mlRes.data.risk_level,
        defaultProbability: mlRes.data.default_probability
      };
    } catch (e) {
      console.warn('[Fleetora Invoice] AI risk service fallback:', e.message);
    }

    const invoiceNumber = `FLT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const invoice = await Invoice.create({
      owner: req.user._id,
      invoiceNumber,
      invoiceType: invoiceType === 'Purchase' ? 'Purchase' : 'Sales',
      party: partyId,
      vehicle: vehicleId || undefined,
      items: computedItems,
      subTotal,
      gstPercent: parsedGst,
      gstAmount,
      grandTotal,
      paidAmount: paid,
      balanceDue,
      paymentStatus,
      paymentHistory: paid > 0 ? [{ amount: paid, mode: 'UPI' }] : [],
      deliveryAddress: deliveryAddress || party.address,
      aiRiskAssessment
    });

    party.totalBilled += grandTotal;
    party.totalPaid += paid;
    party.pendingBalance += balanceDue;
    party.orderCount += 1;
    await party.save();

    const populated = await Invoice.findById(invoice._id)
      .populate('owner', 'name companyName businessAddress businessPhone businessGstin businessLogo phone')
      .populate('party', 'name partyType phone email gstin address')
      .populate('vehicle', 'registrationNumber modelName');

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// UPDATE invoice with incremental payment
router.post('/:id/payments', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const { amount, mode } = req.body;
    const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.user._id });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const payAmt = Number(amount);
    if (!Number.isFinite(payAmt) || payAmt <= 0) {
      return res.status(400).json({ error: 'Payment amount must be greater than 0' });
    }
    const appliedAmt = Math.min(payAmt, invoice.balanceDue);
    if (appliedAmt <= 0) {
      return res.status(400).json({ error: 'Invoice is already fully paid' });
    }

    invoice.paidAmount += appliedAmt;
    invoice.balanceDue = Math.max(0, invoice.grandTotal - invoice.paidAmount);
    invoice.paymentStatus = invoice.balanceDue === 0 ? 'Paid' : 'Partial';
    invoice.paymentHistory.push({ amount: appliedAmt, mode: mode || 'UPI' });
    await invoice.save();

    const party = await Party.findById(invoice.party);
    let paymentEmailSent = false;
    if (party) {
      party.totalPaid += appliedAmt;
      party.pendingBalance = Math.max(0, party.pendingBalance - appliedAmt);
      await party.save();

      if (party.email) {
        try {
          const mailRes = await sendPaymentConfirmationEmail({
            to: party.email,
            partyName: party.name,
            referenceNumber: invoice.invoiceNumber,
            amountPaid: appliedAmt,
            paymentMode: mode || 'UPI',
            balanceDue: invoice.balanceDue,
            totalAmount: invoice.grandTotal
          });
          paymentEmailSent = Boolean(mailRes.sent);
        } catch (mailErr) {
          console.warn('[Fleetora Payment Email] Failed:', mailErr.message);
        }
      }
    }

    res.json({ ...invoice.toObject(), paymentEmailSent });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DOWNLOAD invoice as PDF
router.get('/:id/pdf', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.user._id })
      .populate('owner', 'name companyName businessAddress businessPhone businessGstin businessLogo phone')
      .populate('party', 'name partyType phone email gstin address')
      .populate('vehicle', 'registrationNumber modelName');
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const pdfBuffer = await buildInvoicePdfBuffer(invoice);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Fleetora-${invoice.invoiceNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SEND invoice PDF to customer via Email
router.post('/:id/send-email', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.user._id })
      .populate('owner', 'name companyName businessAddress businessPhone businessGstin businessLogo phone')
      .populate('party', 'name partyType phone email gstin address')
      .populate('vehicle', 'registrationNumber modelName');
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const recipientEmail = String(req.body.toEmail || invoice.party?.email || '').trim();
    if (!recipientEmail || !recipientEmail.includes('@')) {
      return res.status(400).json({ error: 'A valid customer email address is required' });
    }

    const subject = req.body.subject || `Fleetora Tax Invoice ${invoice.invoiceNumber} — ₹${invoice.grandTotal.toLocaleString('en-IN')}`;
    const customNote = req.body.message || `Dear ${invoice.party?.name || 'Customer'}, please find attached your Fleetora GST Tax Invoice (${invoice.invoiceNumber}). Balance Due: ₹${invoice.balanceDue.toLocaleString('en-IN')}.`;

    const pdfBuffer = await buildInvoicePdfBuffer(invoice);
    const mailRes = await sendInvoicePdfEmail({
      to: recipientEmail,
      subject,
      text: customNote,
      invoiceNumber: invoice.invoiceNumber,
      pdfBuffer
    });

    await Notification.create({
      recipient: req.user._id,
      sender: req.user._id,
      type: 'invoice_sent',
      title: `Invoice ${invoice.invoiceNumber} Dispatched`,
      message: mailRes.sent
        ? `PDF invoice emailed to ${recipientEmail}.`
        : `PDF invoice queued in local demo mode for ${recipientEmail}.`,
      relatedInvoice: invoice._id
    });

    res.json({
      sent: mailRes.sent,
      previewMode: mailRes.previewMode,
      toEmail: recipientEmail,
      subject,
      filename: `Fleetora-${invoice.invoiceNumber}.pdf`,
      message: mailRes.sent
        ? `Invoice PDF emailed successfully to ${recipientEmail}`
        : `PDF prepared for ${recipientEmail}. Configure EMAIL_USER & EMAIL_PASS to send live emails.`
    });
  } catch (err) {
    res.status(500).json({ error: `Failed to email invoice: ${err.message}` });
  }
});

// DELETE invoice & roll back party balance
router.delete('/:id', protect, authorizeRoles('owner'), async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.user._id });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const party = await Party.findById(invoice.party);
    if (party) {
      party.totalBilled = Math.max(0, party.totalBilled - invoice.grandTotal);
      party.totalPaid = Math.max(0, party.totalPaid - invoice.paidAmount);
      party.pendingBalance = Math.max(0, party.pendingBalance - invoice.balanceDue);
      party.orderCount = Math.max(0, party.orderCount - 1);
      await party.save();
    }

    await Invoice.findByIdAndDelete(invoice._id);
    res.json({ message: 'Invoice deleted and party ledger adjusted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
