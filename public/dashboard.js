const API_BASE_URL = window.location.origin;
let token = localStorage.getItem('token');
let currentInvoiceId = null;
let hasBusinessDetails = false;

// Check authentication
if (!token) {
    window.location.href = 'index.html';
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    loadBusinessDetails();
    loadInvoices();
    
    // Set today's date as default for invoice date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('invoiceDate').value = today;
    
    // Set due date to 30 days from now
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);
    document.getElementById('dueDate').value = dueDate.toISOString().split('T')[0];
});

// Navigation
function showSection(section, clickedEl) {
    document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
    const sectionEl = document.getElementById(`${section}Section`);
    if (sectionEl) sectionEl.style.display = 'block';

    // Update active nav
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    if (clickedEl) clickedEl.classList.add('active');
    else {
        // Fallback: mark matching nav item as active by text
        const map = { dashboard: 'Dashboard', business: 'Business Details', invoices: 'Invoices' };
        const label = map[section];
        const link = Array.from(document.querySelectorAll('.nav-link')).find(l => l.textContent.trim() === label);
        if (link) link.classList.add('active');
    }

    if (section === 'invoices') {
        loadInvoices();
    } else if (section === 'dashboard') {
        loadDashboard();
    }
}

// Attach nav handlers for proper active state
document.addEventListener('click', (e) => {
    const el = e.target.closest('.nav-link');
    if (!el) return;
    if (el.textContent.includes('Dashboard')) { e.preventDefault(); showSection('dashboard', el); }
    if (el.textContent.includes('Business Details')) { e.preventDefault(); showSection('business', el); }
    if (el.textContent.includes('Invoices')) { e.preventDefault(); showSection('invoices', el); }
});

// Logout
function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}

// Load Dashboard Stats
async function loadDashboard() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/invoices`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const invoices = await response.json();
            const total = invoices.length;
            const paid = invoices.filter(i => i.status === 'paid').length;
            const pending = invoices.filter(i => i.status === 'sent' || i.status === 'draft').length;
            
            document.getElementById('totalInvoices').textContent = total;
            document.getElementById('paidInvoices').textContent = paid;
            document.getElementById('pendingInvoices').textContent = pending;
            
            // Show recent invoices
            const recent = invoices.slice(0, 5);
            const tbody = document.getElementById('recentInvoicesBody');
            tbody.innerHTML = recent.map(invoice => `
                <tr>
                    <td>${invoice.invoiceNumber}</td>
                    <td>${invoice.clientName}</td>
                    <td>${new Date(invoice.invoiceDate).toLocaleDateString()}</td>
                    <td>${formatCurrency(invoice.total, invoice.currency)}</td>
                    <td><span class="badge bg-${getStatusColor(invoice.status)}">${invoice.status}</span></td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewInvoice('${invoice._id}')">View</button>
                    </td>
                </tr>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Load Business Details
async function loadBusinessDetails() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/business`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const business = await response.json();
            hasBusinessDetails = true;
            document.getElementById('businessName').value = business.businessName || '';
            document.getElementById('businessEmail').value = business.businessEmail || '';
            document.getElementById('businessPhone').value = business.businessPhone || '';
            document.getElementById('taxId').value = business.taxId || '';
            document.getElementById('businessStreet').value = business.businessAddress?.street || '';
            document.getElementById('businessCity').value = business.businessAddress?.city || '';
            document.getElementById('businessState').value = business.businessAddress?.state || '';
            document.getElementById('businessZip').value = business.businessAddress?.zipCode || '';
            document.getElementById('businessCountry').value = business.businessAddress?.country || '';
            document.getElementById('accountName').value = business.bankDetails?.accountName || '';
            document.getElementById('accountNumber').value = business.bankDetails?.accountNumber || '';
            document.getElementById('bankName').value = business.bankDetails?.bankName || '';
            document.getElementById('ifscCode').value = business.bankDetails?.ifscCode || '';
        } else if (response.status === 404) {
            hasBusinessDetails = false;
        }
    } catch (error) {
        console.error('Error loading business details:', error);
    }
}

// Save Business Details
document.getElementById('businessForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const businessData = {
        businessName: document.getElementById('businessName').value,
        businessEmail: document.getElementById('businessEmail').value,
        businessPhone: document.getElementById('businessPhone').value,
        taxId: document.getElementById('taxId').value,
        businessAddress: {
            street: document.getElementById('businessStreet').value,
            city: document.getElementById('businessCity').value,
            state: document.getElementById('businessState').value,
            zipCode: document.getElementById('businessZip').value,
            country: document.getElementById('businessCountry').value
        },
        bankDetails: {
            accountName: document.getElementById('accountName').value,
            accountNumber: document.getElementById('accountNumber').value,
            bankName: document.getElementById('bankName').value,
            ifscCode: document.getElementById('ifscCode').value
        }
    };

    try {
        const response = await fetch(`${API_BASE_URL}/api/business`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(businessData)
        });

        const data = await response.json();
        if (response.ok) {
            alert('Business details saved successfully!');
        } else {
            alert(data.message || 'Error saving business details');
        }
    } catch (error) {
        alert('An error occurred. Please try again.');
    }
});

// Load Invoices
async function loadInvoices() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/invoices`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const invoices = await response.json();
            const tbody = document.getElementById('invoicesTableBody');
            tbody.innerHTML = invoices.map(invoice => `
                <tr>
                    <td>${invoice.invoiceNumber}</td>
                    <td>${invoice.clientName}</td>
                    <td>${new Date(invoice.invoiceDate).toLocaleDateString()}</td>
                    <td>${new Date(invoice.dueDate).toLocaleDateString()}</td>
                    <td>${formatCurrency(invoice.total, invoice.currency)}</td>
                    <td><span class="badge bg-${getStatusColor(invoice.status)}">${invoice.status}</span></td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewInvoice('${invoice._id}')">View</button>
                        <button class="btn btn-sm btn-warning" onclick="editInvoice('${invoice._id}')">Edit</button>
                        ${invoice.status !== 'paid' ? `<button class="btn btn-sm btn-success" onclick="markInvoicePaid('${invoice._id}')">Mark Paid</button>` : ''}
                        <button class="btn btn-sm btn-danger" onclick="deleteInvoice('${invoice._id}')">Delete</button>
                    </td>
                </tr>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading invoices:', error);
    }
}

// Show Create Invoice Form
function showCreateInvoice() {
    currentInvoiceId = null;
    document.getElementById('invoiceFormTitle').textContent = 'Create Invoice';
    document.getElementById('invoiceForm').reset();
    document.getElementById('invoiceItems').innerHTML = `
        <div class="item-row mb-3 p-3 border rounded">
            <div class="row">
                <div class="col-md-5 mb-2">
                    <label class="form-label">Description *</label>
                    <input type="text" class="form-control item-description" required>
                </div>
                <div class="col-md-2 mb-2">
                    <label class="form-label">Quantity *</label>
                    <input type="number" class="form-control item-quantity" value="1" min="0" step="0.01" required>
                </div>
                <div class="col-md-2 mb-2">
                    <label class="form-label">Unit Price *</label>
                    <input type="number" class="form-control item-price" value="0" min="0" step="0.01" required>
                </div>
                <div class="col-md-2 mb-2">
                    <label class="form-label">Tax (%)</label>
                    <input type="number" class="form-control item-tax" value="0" min="0" step="0.01">
                </div>
                <div class="col-md-1 mb-2 d-flex align-items-end">
                    <button type="button" class="btn btn-danger btn-sm" onclick="removeItem(this)" style="display: none;">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    updateInvoiceTotals();
    showSection('invoiceForm');
    document.getElementById('invoiceFormSection').style.display = 'block';
}

// Add Invoice Item
function addItem() {
    const itemsDiv = document.getElementById('invoiceItems');
    const newItem = document.createElement('div');
    newItem.className = 'item-row mb-3 p-3 border rounded';
    newItem.innerHTML = `
        <div class="row">
            <div class="col-md-5 mb-2">
                <label class="form-label">Description *</label>
                <input type="text" class="form-control item-description" required>
            </div>
            <div class="col-md-2 mb-2">
                <label class="form-label">Quantity *</label>
                <input type="number" class="form-control item-quantity" value="1" min="0" step="0.01" required>
            </div>
            <div class="col-md-2 mb-2">
                <label class="form-label">Unit Price *</label>
                <input type="number" class="form-control item-price" value="0" min="0" step="0.01" required>
            </div>
            <div class="col-md-2 mb-2">
                <label class="form-label">Tax (%)</label>
                <input type="number" class="form-control item-tax" value="0" min="0" step="0.01">
            </div>
            <div class="col-md-1 mb-2 d-flex align-items-end">
                <button type="button" class="btn btn-danger btn-sm" onclick="removeItem(this)">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `;
    itemsDiv.appendChild(newItem);
    
    // Add event listeners
    newItem.querySelectorAll('.item-quantity, .item-price, .item-tax').forEach(input => {
        input.addEventListener('input', updateInvoiceTotals);
    });
    
    // Show delete buttons if more than one item
    if (itemsDiv.children.length > 1) {
        itemsDiv.querySelectorAll('.btn-danger').forEach(btn => btn.style.display = 'block');
    }
}

// Remove Invoice Item
function removeItem(btn) {
    const itemRow = btn.closest('.item-row');
    itemRow.remove();
    updateInvoiceTotals();
    
    // Hide delete buttons if only one item left
    const itemsDiv = document.getElementById('invoiceItems');
    if (itemsDiv.children.length === 1) {
        itemsDiv.querySelector('.btn-danger').style.display = 'none';
    }
}

// Update Invoice Totals
function updateInvoiceTotals() {
    const items = document.querySelectorAll('.item-row');
    let subtotal = 0;
    
    items.forEach(item => {
        const quantity = parseFloat(item.querySelector('.item-quantity').value) || 0;
        const price = parseFloat(item.querySelector('.item-price').value) || 0;
        subtotal += quantity * price;
    });
    
    const taxRate = parseFloat(document.getElementById('taxRate').value) || 0;
    const taxAmount = subtotal * (taxRate / 100);
    const total = subtotal + taxAmount;
    
    const currency = document.getElementById('currency').value;
    document.getElementById('invoiceSubtotal').textContent = formatCurrency(subtotal, currency);
    document.getElementById('invoiceTax').textContent = formatCurrency(taxAmount, currency);
    document.getElementById('invoiceTotal').textContent = formatCurrency(total, currency);
}

// Add event listeners for totals calculation
document.getElementById('taxRate')?.addEventListener('input', updateInvoiceTotals);
document.getElementById('currency')?.addEventListener('change', updateInvoiceTotals);
document.getElementById('invoiceItems')?.addEventListener('input', (e) => {
    if (e.target.classList.contains('item-quantity') || 
        e.target.classList.contains('item-price') || 
        e.target.classList.contains('item-tax')) {
        updateInvoiceTotals();
    }
});

// Save Invoice
document.getElementById('invoiceForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    // Require business details first
    if (!hasBusinessDetails) {
        alert('Please add your business details before creating invoices.');
        showSection('business');
        return;
    }
    
    const items = Array.from(document.querySelectorAll('.item-row')).map(item => ({
        description: item.querySelector('.item-description').value,
        quantity: parseFloat(item.querySelector('.item-quantity').value),
        unitPrice: parseFloat(item.querySelector('.item-price').value),
        tax: parseFloat(item.querySelector('.item-tax').value) || 0
    }));

    // Basic validation
    const invalidItem = items.find(i => !i.description || isNaN(i.quantity) || isNaN(i.unitPrice));
    if (invalidItem || items.length === 0) {
        alert('Please provide at least one valid item with description, quantity and unit price.');
        return;
    }
    
    const invoiceData = {
        clientName: document.getElementById('clientName').value,
        clientEmail: document.getElementById('clientEmail').value,
        clientAddress: {
            street: document.getElementById('clientStreet').value,
            city: document.getElementById('clientCity').value,
            state: document.getElementById('clientState').value,
            zipCode: document.getElementById('clientZip').value
        },
        invoiceDate: document.getElementById('invoiceDate').value,
        dueDate: document.getElementById('dueDate').value,
        currency: document.getElementById('currency').value,
        taxRate: parseFloat(document.getElementById('taxRate').value) || 0,
        notes: document.getElementById('invoiceNotes').value,
        items
    };
    
    try {
        const url = currentInvoiceId 
            ? `${API_BASE_URL}/api/invoices/${currentInvoiceId}`
            : `${API_BASE_URL}/api/invoices`;
        const method = currentInvoiceId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(invoiceData)
        });
        
        const data = await response.json();
        if (response.ok) {
            alert('Invoice saved successfully!');
            cancelInvoiceForm();
            loadInvoices();
            loadDashboard();
        } else {
            alert(data.message || 'Error saving invoice');
        }
    } catch (error) {
        alert('An error occurred. Please try again.');
    }
});

// View Invoice
async function viewInvoice(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/invoices/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const invoice = await response.json();
            const invoiceWindow = window.open('', '_blank');
            invoiceWindow.document.write(generateInvoiceHTML(invoice));
        }
    } catch (error) {
        alert('Error loading invoice');
    }
}

// Edit Invoice
async function editInvoice(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/invoices/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const invoice = await response.json();
            currentInvoiceId = invoice._id;
            document.getElementById('invoiceFormTitle').textContent = 'Edit Invoice';
            
            document.getElementById('clientName').value = invoice.clientName;
            document.getElementById('clientEmail').value = invoice.clientEmail;
            document.getElementById('clientStreet').value = invoice.clientAddress?.street || '';
            document.getElementById('clientCity').value = invoice.clientAddress?.city || '';
            document.getElementById('clientState').value = invoice.clientAddress?.state || '';
            document.getElementById('clientZip').value = invoice.clientAddress?.zipCode || '';
            document.getElementById('invoiceDate').value = new Date(invoice.invoiceDate).toISOString().split('T')[0];
            document.getElementById('dueDate').value = new Date(invoice.dueDate).toISOString().split('T')[0];
            document.getElementById('currency').value = invoice.currency;
            document.getElementById('taxRate').value = invoice.taxRate;
            document.getElementById('invoiceNotes').value = invoice.notes || '';
            
            // Load items
            const itemsDiv = document.getElementById('invoiceItems');
            itemsDiv.innerHTML = invoice.items.map((item, index) => `
                <div class="item-row mb-3 p-3 border rounded">
                    <div class="row">
                        <div class="col-md-5 mb-2">
                            <label class="form-label">Description *</label>
                            <input type="text" class="form-control item-description" value="${item.description}" required>
                        </div>
                        <div class="col-md-2 mb-2">
                            <label class="form-label">Quantity *</label>
                            <input type="number" class="form-control item-quantity" value="${item.quantity}" min="0" step="0.01" required>
                        </div>
                        <div class="col-md-2 mb-2">
                            <label class="form-label">Unit Price *</label>
                            <input type="number" class="form-control item-price" value="${item.unitPrice}" min="0" step="0.01" required>
                        </div>
                        <div class="col-md-2 mb-2">
                            <label class="form-label">Tax (%)</label>
                            <input type="number" class="form-control item-tax" value="${item.tax || 0}" min="0" step="0.01">
                        </div>
                        <div class="col-md-1 mb-2 d-flex align-items-end">
                            <button type="button" class="btn btn-danger btn-sm" onclick="removeItem(this)" ${invoice.items.length === 1 ? 'style="display: none;"' : ''}>
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
            
            updateInvoiceTotals();
            showSection('invoiceForm');
            document.getElementById('invoiceFormSection').style.display = 'block';
        }
    } catch (error) {
        alert('Error loading invoice');
    }
}

// Delete Invoice
async function deleteInvoice(id) {
    if (!confirm('Are you sure you want to delete this invoice?')) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/invoices/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            alert('Invoice deleted successfully!');
            loadInvoices();
            loadDashboard();
        } else {
            alert('Error deleting invoice');
        }
    } catch (error) {
        alert('An error occurred. Please try again.');
    }
}

// Mark Invoice as Paid
async function markInvoicePaid(id) {
    if (!confirm('Mark this invoice as paid? A summary email will be sent to your business email if email is configured.')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/api/invoices/${id}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: 'paid' })
        });

        const data = await response.json();
        if (response.ok) {
            alert('Invoice marked as paid. Check your business email for a summary.');
            loadInvoices();
            loadDashboard();
        } else {
            alert(data.message || 'Could not mark invoice as paid.');
        }
    } catch (error) {
        alert('An error occurred. Please try again.');
    }
}

// Cancel Invoice Form
function cancelInvoiceForm() {
    document.getElementById('invoiceFormSection').style.display = 'none';
    showSection('invoices');
}

// Generate Invoice HTML for printing
function generateInvoiceHTML(invoice) {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Invoice ${invoice.invoiceNumber}</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .header { border-bottom: 2px solid #667eea; padding-bottom: 20px; margin-bottom: 20px; }
                .invoice-details { float: right; text-align: right; }
                .client-details { margin-bottom: 20px; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
                th { background-color: #667eea; color: white; }
                .total-section { text-align: right; margin-top: 20px; }
                .total-section div { margin: 5px 0; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>${invoice.businessId?.businessName || 'Business Name'}</h1>
                <div class="invoice-details">
                    <h2>INVOICE</h2>
                    <p><strong>Invoice #:</strong> ${invoice.invoiceNumber}</p>
                    <p><strong>Date:</strong> ${new Date(invoice.invoiceDate).toLocaleDateString()}</p>
                    <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
                </div>
            </div>
            <div class="client-details">
                <h3>Bill To:</h3>
                <p>${invoice.clientName}<br>
                ${invoice.clientEmail}<br>
                ${invoice.clientAddress?.street || ''}<br>
                ${invoice.clientAddress?.city || ''}, ${invoice.clientAddress?.state || ''} ${invoice.clientAddress?.zipCode || ''}</p>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoice.items.map(item => `
                        <tr>
                            <td>${item.description}</td>
                            <td>${item.quantity}</td>
                            <td>${formatCurrency(item.unitPrice, invoice.currency)}</td>
                            <td>${formatCurrency(item.quantity * item.unitPrice, invoice.currency)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div class="total-section">
                <div>Subtotal: ${formatCurrency(invoice.subtotal, invoice.currency)}</div>
                <div>Tax (${invoice.taxRate}%): ${formatCurrency(invoice.taxAmount, invoice.currency)}</div>
                <div><strong>Total: ${formatCurrency(invoice.total, invoice.currency)}</strong></div>
            </div>
            ${invoice.notes ? `<div style="margin-top: 30px;"><strong>Notes:</strong><br>${invoice.notes}</div>` : ''}
        </body>
        </html>
    `;
}

// Helper Functions
function formatCurrency(amount, currency = 'USD') {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency
    }).format(amount);
}

function getStatusColor(status) {
    const colors = {
        'draft': 'secondary',
        'sent': 'info',
        'paid': 'success',
        'overdue': 'danger',
        'cancelled': 'dark'
    };
    return colors[status] || 'secondary';
}

