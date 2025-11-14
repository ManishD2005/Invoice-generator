const express = require('express');
const Invoice = require('../models/Invoice');
const Business = require('../models/Business');
const auth = require('../middleware/auth');
const axios = require('axios');
const { sendInvoiceSummary } = require('../utils/email');

const router = express.Router();

// Get all invoices for user
router.get('/', auth, async (req, res) => {
  try {
    const invoices = await Invoice.find({ userId: req.user._id })
      .populate('businessId')
      .sort({ createdAt: -1 });
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single invoice
router.get('/:id', auth, async (req, res) => {
  try {
    const invoice = await Invoice.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).populate('businessId');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(invoice);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create invoice
router.post('/', auth, async (req, res) => {
  try {
    const business = await Business.findOne({ userId: req.user._id });
    if (!business) {
      return res.status(400).json({ message: 'Please set up business details first' });
    }

    const { items, invoiceDate, dueDate, clientName, clientEmail, clientAddress, taxRate, currency, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Invoice must have at least one item' });
    }

    // Calculate totals
    let subtotal = 0;
    items.forEach(item => {
      const itemTotal = item.quantity * item.unitPrice;
      subtotal += itemTotal;
    });

    const taxAmount = subtotal * (taxRate || 0) / 100;
    const total = subtotal + taxAmount;

    // Generate invoice number
    const invoiceCount = await Invoice.countDocuments({ userId: req.user._id });
    const invoiceNumber = `INV-${Date.now()}-${invoiceCount + 1}`;

    // Currency conversion if needed (using exchange rate API)
    let convertedTotal = total;
    let convertedCurrency = currency || 'USD';
    
    if (currency && currency !== 'USD') {
      try {
        const exchangeRate = await getExchangeRate('USD', currency);
        convertedTotal = total * exchangeRate;
      } catch (error) {
        console.error('Currency conversion error:', error);
        // Continue with original currency if conversion fails
      }
    }

    const invoice = new Invoice({
      userId: req.user._id,
      businessId: business._id,
      invoiceNumber,
      invoiceDate: invoiceDate || new Date(),
      dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      clientName,
      clientEmail,
      clientAddress,
      items,
      subtotal,
      taxRate: taxRate || 0,
      taxAmount,
      total: convertedTotal,
      currency: convertedCurrency,
      notes,
      status: 'draft'
    });

    await invoice.save();
    await invoice.populate('businessId');

    res.status(201).json({ message: 'Invoice created successfully', invoice });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update invoice
router.put('/:id', auth, async (req, res) => {
  try {
    const invoice = await Invoice.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const { items, taxRate, currency } = req.body;

    // Recalculate totals if items or tax rate changed
    if (items && items.length > 0) {
      let subtotal = 0;
      items.forEach(item => {
        const itemTotal = item.quantity * item.unitPrice;
        subtotal += itemTotal;
      });

      const taxAmount = subtotal * (taxRate || invoice.taxRate || 0) / 100;
      const total = subtotal + taxAmount;

      invoice.items = items;
      invoice.subtotal = subtotal;
      invoice.taxRate = taxRate || invoice.taxRate;
      invoice.taxAmount = taxAmount;
      invoice.total = total;
    }

    // Update other fields
    Object.keys(req.body).forEach(key => {
      if (key !== 'items' && key !== 'taxRate' && key !== 'subtotal' && key !== 'taxAmount' && key !== 'total') {
        invoice[key] = req.body[key];
      }
    });

    await invoice.save();
    await invoice.populate('businessId');

    res.json({ message: 'Invoice updated successfully', invoice });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update invoice status
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const invoice = await Invoice.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).populate('businessId');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const previousStatus = invoice.status;
    invoice.status = status;
    await invoice.save();
    await invoice.populate('businessId');

    if (status === 'paid' && previousStatus !== 'paid') {
      try {
        // Ensure businessId is populated before converting to object
        // Convert to plain object but preserve populated fields
        const invoiceObj = invoice.toObject({ virtuals: true });
        // Ensure businessId is included as populated object
        if (invoice.businessId && typeof invoice.businessId === 'object') {
          invoiceObj.businessId = invoice.businessId.toObject ? invoice.businessId.toObject() : invoice.businessId;
        }
        
        // Send email to business email from invoice's business details
        await sendInvoiceSummary({
          invoice: invoiceObj
        });
        console.log('Invoice summary email sent successfully');
      } catch (emailError) {
        console.error('Failed to send invoice summary email:', emailError.message);
        console.error('Email error stack:', emailError.stack);
        // Don't fail the request if email fails, just log it
      }
    }

    res.json({ message: 'Invoice status updated successfully', invoice });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete invoice
router.delete('/:id', auth, async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Helper function to get exchange rate
async function getExchangeRate(from, to) {
  try {
    // Using exchangerate-api.com (free tier available)
    const apiKey = process.env.EXCHANGE_RATE_API_KEY || '';
    const url = apiKey 
      ? `https://v6.exchangerate-api.com/v6/${apiKey}/pair/${from}/${to}`
      : `https://api.exchangerate-api.com/v4/latest/${from}`;
    
    const response = await axios.get(url);
    
    if (apiKey) {
      return response.data.conversion_rate;
    } else {
      return response.data.rates[to] || 1;
    }
  } catch (error) {
    console.error('Exchange rate API error:', error);
    return 1; // Return 1 if API fails (no conversion)
  }
}

module.exports = router;

