const PDFDocument = require('pdfkit');

/**
 * Generates a formatted GST Tax Invoice PDF buffer for download or email attachment.
 */
function buildInvoicePdfBuffer(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const formatInr = (val) => `Rs. ${Number(val || 0).toLocaleString('en-IN')}`;

    // Header banner
    doc.rect(45, 45, 505, 72).fill('#0f172a');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text('FLEETORA LOGISTICS & TRADERS', 62, 62);
    doc.fillColor('#cbd5e1').font('Helvetica').fontSize(9)
      .text('Pune-Nashik Highway, Pimpri, Pune, Maharashtra - 411018', 62, 87)
      .text('GSTIN: 27AABCF1429B1Z5 | Phone: +91 98220 11223', 62, 99);

    doc.fillColor('#818cf8').font('Helvetica-Bold').fontSize(12)
      .text(`${(invoice.invoiceType || 'Sales').toUpperCase()} TAX INVOICE`, 360, 62, { width: 175, align: 'right' });
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11)
      .text(invoice.invoiceNumber, 360, 80, { width: 175, align: 'right' });
    doc.fillColor('#cbd5e1').font('Helvetica').fontSize(9)
      .text(`Date: ${new Date(invoice.createdAt || Date.now()).toLocaleDateString('en-IN')}`, 360, 96, { width: 175, align: 'right' });

    // Party & Dispatch info box
    const infoTop = 135;
    doc.roundedRect(45, infoTop, 505, 84, 6).fillAndStroke('#f8fafc', '#e2e8f0');

    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8)
      .text(`BILLED TO (${(invoice.party?.partyType || 'Customer').toUpperCase()})`, 60, infoTop + 12);
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(11)
      .text(invoice.party?.name || 'Customer', 60, infoTop + 25);
    doc.fillColor('#334155').font('Helvetica').fontSize(9)
      .text(invoice.deliveryAddress || invoice.party?.address || '-', 60, infoTop + 40, { width: 250 })
      .text(`Phone: ${invoice.party?.phone || '-'}`, 60, infoTop + 62);
    if (invoice.party?.gstin) {
      doc.text(`GSTIN: ${invoice.party.gstin}`, 60, infoTop + 72);
    }

    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8)
      .text('DISPATCH & PAYMENT STATUS', 330, infoTop + 12, { width: 205, align: 'right' });
    doc.fillColor('#0f172a').font('Helvetica').fontSize(9)
      .text(`Vehicle: ${invoice.vehicle?.registrationNumber || 'Direct Dispatch'}`, 330, infoTop + 28, { width: 205, align: 'right' })
      .text(`Payment Status: ${invoice.paymentStatus}`, 330, infoTop + 44, { width: 205, align: 'right' })
      .text(`AI Credit Risk: ${invoice.aiRiskAssessment?.riskLevel || 'Low'}`, 330, infoTop + 60, { width: 205, align: 'right' });

    // Items table header
    let y = 240;
    doc.rect(45, y, 505, 24).fill('#e2e8f0');
    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(9)
      .text('#', 55, y + 7, { width: 25 })
      .text('Material / Freight Description', 80, y + 7, { width: 215 })
      .text('Qty', 300, y + 7, { width: 70, align: 'right' })
      .text('Rate', 375, y + 7, { width: 80, align: 'right' })
      .text('Amount', 460, y + 7, { width: 80, align: 'right' });

    y += 28;
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    items.forEach((item, idx) => {
      doc.fillColor('#0f172a').font('Helvetica').fontSize(9.5)
        .text(String(idx + 1), 55, y, { width: 25 })
        .text(item.description || '-', 80, y, { width: 215 })
        .text(`${item.quantity} ${item.unit || ''}`.trim(), 300, y, { width: 70, align: 'right' })
        .text(formatInr(item.rate), 375, y, { width: 80, align: 'right' })
        .text(formatInr(item.amount), 460, y, { width: 80, align: 'right' });

      y += 22;
      doc.moveTo(45, y - 4).lineTo(550, y - 4).strokeColor('#e2e8f0').stroke();
    });

    // Totals block
    y += 14;
    const totalsX = 335;
    doc.fillColor('#475569').font('Helvetica').fontSize(9.5)
      .text('Subtotal:', totalsX, y, { width: 110 })
      .text(formatInr(invoice.subTotal), 450, y, { width: 90, align: 'right' });
    y += 18;
    doc.text(`GST (${invoice.gstPercent ?? 18}%):`, totalsX, y, { width: 110 })
      .text(formatInr(invoice.gstAmount), 450, y, { width: 90, align: 'right' });
    y += 20;
    doc.moveTo(totalsX, y - 4).lineTo(550, y - 4).strokeColor('#94a3b8').stroke();
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(11)
      .text('Grand Total:', totalsX, y, { width: 110 })
      .text(formatInr(invoice.grandTotal), 450, y, { width: 90, align: 'right' });
    y += 20;
    doc.fillColor('#047857').font('Helvetica').fontSize(9.5)
      .text('Paid Amount:', totalsX, y, { width: 110 })
      .text(formatInr(invoice.paidAmount), 450, y, { width: 90, align: 'right' });
    y += 18;
    doc.fillColor('#be123c').font('Helvetica-Bold').fontSize(10.5)
      .text('Balance Due:', totalsX, y, { width: 110 })
      .text(formatInr(invoice.balanceDue), 450, y, { width: 90, align: 'right' });

    // Footer
    const footerY = 740;
    doc.moveTo(45, footerY).lineTo(550, footerY).strokeColor('#cbd5e1').stroke();
    doc.fillColor('#64748b').font('Helvetica').fontSize(8.5)
      .text('Customer / Site Receiver Signature', 45, footerY + 12)
      .text('Authorized Signatory — Fleetora ERP', 360, footerY + 12, { width: 190, align: 'right' });

    doc.end();
  });
}

module.exports = { buildInvoicePdfBuffer };
