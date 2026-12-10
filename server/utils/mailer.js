const nodemailer = require('nodemailer');

function getMailConfig() {
  const gmailUser = (process.env.EMAIL_USER || '').trim();
  const gmailPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '').trim();
  if (gmailUser && gmailPass) {
    return {
      mode: 'gmail',
      user: gmailUser,
      pass: gmailPass,
      from: (process.env.EMAIL_FROM || process.env.SMTP_FROM || `Fleetora ERP <${gmailUser}>`).trim()
    };
  }

  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  if (smtpHost && smtpUser && smtpPass) {
    return {
      mode: 'smtp',
      host: smtpHost,
      port: Number(process.env.SMTP_PORT) || 587,
      user: smtpUser,
      pass: smtpPass,
      from: (process.env.SMTP_FROM || process.env.EMAIL_FROM || `Fleetora ERP <${smtpUser}>`).trim()
    };
  }

  return null;
}

function isEmailConfigured() {
  return Boolean(getMailConfig());
}

function createTransporter() {
  const cfg = getMailConfig();
  if (!cfg) return null;

  if (cfg.mode === 'gmail') {
    return {
      from: cfg.from,
      transporter: nodemailer.createTransport({
        service: 'gmail',
        auth: { user: cfg.user, pass: cfg.pass }
      })
    };
  }

  return {
    from: cfg.from,
    transporter: nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass }
    })
  };
}

async function sendMail({ to, subject, text, html, attachments }) {
  if (!to || !String(to).includes('@')) {
    return { sent: false, previewMode: true, error: 'Missing valid recipient email' };
  }

  const client = createTransporter();
  if (!client) {
    return { sent: false, previewMode: true, error: 'Email credentials not configured' };
  }

  const info = await client.transporter.sendMail({
    from: client.from,
    to: String(to).trim(),
    subject,
    text,
    html,
    attachments
  });

  return { sent: true, previewMode: false, messageId: info.messageId };
}

function wrapHtml(title, bodyHtml) {
  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:580px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:#0f172a;color:#ffffff;padding:18px 24px;">
        <h2 style="margin:0;font-size:18px;letter-spacing:-0.3px;">Fleetora Logistics ERP</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#94a3b8;">${title}</p>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
        ${bodyHtml}
      </div>
      <div style="background:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
        Automated notification from Fleetora ERP. Please do not share OTP codes with anyone.
      </div>
    </div>
  `;
}

async function sendRegistrationVerificationEmail({ to, name, role, otp }) {
  const subject = `Verify Your Fleetora ${role === 'driver' ? 'Driver' : 'Owner'} Account`;
  const text = `Hi ${name}, welcome to Fleetora! Your email verification code is: ${otp} (valid for 15 minutes).`;
  const html = wrapHtml(
    'Account Email Verification',
    `<p>Hi <b>${name}</b>,</p>
     <p>Welcome to Fleetora! Your <b>${role === 'driver' ? 'Fleet Driver' : 'Business Owner'}</b> account has been created.</p>
     <p>Use this 6-digit verification code in Settings or Auth to verify your email address:</p>
     <div style="margin:16px 0;padding:14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;text-align:center;font-size:24px;font-weight:800;letter-spacing:6px;color:#1d4ed8;">${otp}</div>
     <p style="font-size:12px;color:#64748b;">This code expires in 15 minutes.</p>`
  );
  return sendMail({ to, subject, text, html });
}

async function sendPasswordResetOtpEmail({ to, name, otp }) {
  const subject = 'Fleetora Password Reset OTP';
  const text = `Hi ${name || 'User'}, your Fleetora password reset OTP is ${otp}. It is valid for 15 minutes.`;
  const html = wrapHtml(
    'Password Reset Request',
    `<p>Hi <b>${name || 'User'}</b>,</p>
     <p>We received a request to reset your Fleetora password. Enter the OTP below to choose a new password:</p>
     <div style="margin:16px 0;padding:14px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;text-align:center;font-size:24px;font-weight:800;letter-spacing:6px;color:#b91c1c;">${otp}</div>
     <p style="font-size:12px;color:#64748b;">Valid for 15 minutes. If you did not request this, you can safely ignore this email.</p>`
  );
  return sendMail({ to, subject, text, html });
}

async function sendTripAssignmentEmail({ to, driverName, tripCode, vehicleReg, originName, destName, distanceKm, cargoDescription }) {
  const subject = `New Trip Assigned: ${tripCode} (${originName} → ${destName})`;
  const text = `Hi ${driverName}, you have been assigned trip ${tripCode} on vehicle ${vehicleReg}. Route: ${originName} to ${destName} (${distanceKm} km). Cargo: ${cargoDescription}. Please open the Driver Portal to complete your camera safety check.`;
  const html = wrapHtml(
    `Trip Assignment • ${tripCode}`,
    `<p>Hi <b>${driverName}</b>,</p>
     <p>A new heavy-vehicle trip has been assigned to you:</p>
     <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">
       <tr><td style="padding:6px 0;color:#64748b;">Trip Code:</td><td><b>${tripCode}</b></td></tr>
       <tr><td style="padding:6px 0;color:#64748b;">Vehicle:</td><td><b>${vehicleReg}</b></td></tr>
       <tr><td style="padding:6px 0;color:#64748b;">Route:</td><td><b>${originName} &rarr; ${destName}</b> (${distanceKm} km)</td></tr>
       <tr><td style="padding:6px 0;color:#64748b;">Material:</td><td>${cargoDescription}</td></tr>
     </table>
     <p>Please open the <b>Fleetora Driver Portal</b>, review road height/length clearance on the map, and complete your live camera check before starting.</p>`
  );
  return sendMail({ to, subject, text, html });
}

async function sendInvoicePdfEmail({ to, subject, text, invoiceNumber, pdfBuffer }) {
  const html = wrapHtml(
    `GST Tax Invoice • ${invoiceNumber}`,
    `<p>${String(text || '').replace(/\n/g, '<br/>')}</p>
     <p style="margin-top:14px;font-size:13px;color:#475569;">Please find your GST Tax Invoice PDF attached to this email.</p>`
  );
  return sendMail({
    to,
    subject,
    text,
    html,
    attachments: [
      {
        filename: `Fleetora-${invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  });
}

async function sendPaymentConfirmationEmail({ to, partyName, referenceNumber, amountPaid, paymentMode, balanceDue, totalAmount }) {
  const subject = `Payment Received: ₹${Number(amountPaid).toLocaleString('en-IN')} for ${referenceNumber}`;
  const text = `Dear ${partyName || 'Customer'}, we have received a payment of Rs. ${amountPaid} via ${paymentMode || 'UPI'} for ${referenceNumber}. Total: Rs. ${totalAmount}, Remaining Balance: Rs. ${balanceDue}. Thank you!`;
  const html = wrapHtml(
    `Payment Receipt • ${referenceNumber}`,
    `<p>Dear <b>${partyName || 'Customer'}</b>,</p>
     <p>Thank you! Your payment has been recorded in Fleetora:</p>
     <div style="margin:14px 0;padding:14px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;">
       <p style="margin:0 0 6px;"><b>Amount Paid:</b> ₹${Number(amountPaid).toLocaleString('en-IN')} (${paymentMode || 'UPI'})</p>
       <p style="margin:0 0 6px;"><b>Reference:</b> ${referenceNumber}</p>
       <p style="margin:0 0 6px;"><b>Total Billed:</b> ₹${Number(totalAmount).toLocaleString('en-IN')}</p>
       <p style="margin:0;"><b>Remaining Balance:</b> ₹${Number(balanceDue).toLocaleString('en-IN')}</p>
     </div>`
  );
  return sendMail({ to, subject, text, html });
}

async function sendDriverInvitationEmail({ to, driverName, ownerName, companyName, password, loginUrl }) {
  const portalUrl = loginUrl || process.env.CLIENT_URL || 'http://localhost:5173';
  const subject = `Welcome to ${companyName || 'Fleetora'} — Your Driver Login Credentials`;
  const text = `Hi ${driverName}, ${ownerName} (${companyName || 'Fleetora'}) created your Driver account. Sign in at ${portalUrl} with Email: ${to} and Password: ${password}.`;
  const html = wrapHtml(
    `Driver Portal Invitation • ${companyName || 'Fleetora'}`,
    `<p>Hi <b>${driverName}</b>,</p>
     <p><b>${ownerName}</b> from <b>${companyName || 'Fleetora Logistics'}</b> has added you as a Fleet Driver.</p>
     <p>You can log in directly using the credentials below:</p>
     <div style="margin:14px 0;padding:14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;font-size:13px;">
       <p style="margin:0 0 6px;"><b>Portal URL:</b> <a href="${portalUrl}">${portalUrl}</a></p>
       <p style="margin:0 0 6px;"><b>Email:</b> ${to}</p>
       <p style="margin:0;"><b>Temporary Password:</b> ${password}</p>
     </div>
     <p style="font-size:12px;color:#64748b;">Please change your password from Settings after your first login.</p>`
  );
  return sendMail({ to, subject, text, html });
}

module.exports = {
  isEmailConfigured,
  sendMail,
  sendRegistrationVerificationEmail,
  sendPasswordResetOtpEmail,
  sendDriverInvitationEmail,
  sendTripAssignmentEmail,
  sendInvoicePdfEmail,
  sendPaymentConfirmationEmail
};
