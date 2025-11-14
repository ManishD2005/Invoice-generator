const nodemailer = require('nodemailer');

function createTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error('SMTP configuration is missing. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
}

function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount || 0);
  } catch (error) {
    return `${currency || 'USD'} ${amount?.toFixed ? amount.toFixed(2) : amount}`;
  }
}

function buildInvoiceHtml(invoice) {
  const itemsRows = (invoice.items || [])
    .map(
      item => `
        <tr>
          <td>${item.description}</td>
          <td style="text-align:center;">${item.quantity}</td>
          <td style="text-align:right;">${formatMoney(item.unitPrice, invoice.currency)}</td>
          <td style="text-align:right;">${formatMoney(item.quantity * item.unitPrice, invoice.currency)}</td>
        </tr>`
    )
    .join('');

  return `
    <div style="font-family:Inter,Arial,sans-serif; max-width:600px; margin:0 auto;">
      <h2 style="margin-bottom:8px;">Invoice ${invoice.invoiceNumber}</h2>
      <p style="margin-top:0; color:#555;">Marked as paid on ${new Date().toLocaleDateString()}</p>
      <table style="width:100%; border-collapse:collapse; margin-top:16px;">
        <thead>
          <tr>
            <th style="text-align:left; border-bottom:1px solid #e5e5e7; padding-bottom:8px;">Description</th>
            <th style="text-align:center; border-bottom:1px solid #e5e5e7; padding-bottom:8px;">Qty</th>
            <th style="text-align:right; border-bottom:1px solid #e5e5e7; padding-bottom:8px;">Unit</th>
            <th style="text-align:right; border-bottom:1px solid #e5e5e7; padding-bottom:8px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
      <div style="margin-top:24px;">
        <p><strong>Subtotal:</strong> ${formatMoney(invoice.subtotal, invoice.currency)}</p>
        <p><strong>Tax (${invoice.taxRate || 0}%):</strong> ${formatMoney(invoice.taxAmount, invoice.currency)}</p>
        <p><strong>Total Paid:</strong> ${formatMoney(invoice.total, invoice.currency)}</p>
      </div>
      <div style="margin-top:24px;">
        <p style="margin:0; color:#555;">Client: ${invoice.clientName} (${invoice.clientEmail || 'n/a'})</p>
        <p style="margin:0; color:#555;">Invoice Date: ${new Date(invoice.invoiceDate).toLocaleDateString()}</p>
        <p style="margin:0; color:#555;">Notes: ${invoice.notes || '—'}</p>
      </div>
    </div>
  `;
}

async function sendInvoiceSummary({ invoice }) {
  try {
    // Use business email from the invoice's business details
    // Handle both populated object and plain object formats
    let businessEmail = null;
    
    if (invoice.businessId) {
      // If businessId is populated (object), get email directly
      if (typeof invoice.businessId === 'object' && invoice.businessId.businessEmail) {
        businessEmail = invoice.businessId.businessEmail;
      }
      // If businessId is just an ObjectId, we need to fetch it
      else if (typeof invoice.businessId === 'string' || invoice.businessId._id) {
        const Business = require('../models/Business');
        const business = await Business.findById(invoice.businessId._id || invoice.businessId);
        if (business) {
          businessEmail = business.businessEmail;
        }
      }
    }
    
    if (!businessEmail) {
      console.warn('Business email not found. Invoice data:', {
        hasBusinessId: !!invoice.businessId,
        businessIdType: typeof invoice.businessId,
        businessIdValue: invoice.businessId
      });
      return;
    }

    // Check SMTP configuration
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      console.error('SMTP configuration missing. Required: SMTP_HOST, SMTP_USER, SMTP_PASS');
      throw new Error('SMTP configuration is missing. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env');
    }

    const transporter = createTransport();
    const from = process.env.SMTP_FROM || 'Invoice Platform <no-reply@example.com>';

    const html = buildInvoiceHtml(invoice);

    console.log(`Sending invoice summary email to: ${businessEmail}`);
    
    const info = await transporter.sendMail({
      from,
      to: businessEmail,
      subject: `Invoice ${invoice.invoiceNumber} marked as paid`,
      html
    });

    console.log('Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending invoice summary email:', error.message);
    console.error('Full error:', error);
    throw error;
  }
}

module.exports = { sendInvoiceSummary };

