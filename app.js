// app.js - Fully working version

const { jsPDF } = window.jspdf;

function formatCurrency(amount, currency = 'NGN') {
    const symbols = { USD: '$', EUR: '€', GBP: '£', NGN: '₦' };
    const symbol = symbols[currency] || '₦';
    const num = parseFloat(amount) || 0;

    if (currency === 'NGN') {
        return `${symbol}${num.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    }
    return `${symbol}${num.toFixed(2)}`;
}

function calculateTotals() {
    const rows = document.querySelectorAll('#items-body tr');
    let subtotal = 0;

    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const total = qty * price;
        row.querySelector('.item-total').textContent = formatCurrency(total, document.getElementById('currency').value);
        subtotal += total;
    });

    const taxRate = parseFloat(document.getElementById('tax').value) || 0;
    const discountRate = parseFloat(document.getElementById('discount').value) || 0;
    const tax = subtotal * (taxRate / 100);
    const discount = subtotal * (discountRate / 100);
    const total = subtotal + tax - discount;

    return { subtotal, tax, discount, total, taxRate, discountRate };
}

function updatePreview() {
    document.getElementById('preview-business-name').textContent = document.getElementById('business-name').value || 'Your Business';
    document.getElementById('preview-business-email').textContent = document.getElementById('business-email').value || 'email@business.com';
    document.getElementById('preview-client-name').textContent = document.getElementById('client-name').value || 'Client Name';
    document.getElementById('preview-invoice-number').textContent = document.getElementById('invoice-number').value;
    document.getElementById('preview-invoice-date').textContent = document.getElementById('invoice-date').value.replace(/-/g, '/') || 'YYYY/MM/DD';
    document.getElementById('preview-notes').textContent = document.getElementById('notes').value || '';

    const previewItems = document.getElementById('preview-items');
    previewItems.innerHTML = '';
    const currency = document.getElementById('currency').value;

    document.querySelectorAll('#items-body tr').forEach(row => {
        const name = row.querySelector('.item-name').value || 'Item';
        const qty = row.querySelector('.item-qty').value || '0';
        const price = row.querySelector('.item-price').value || '0';
        const total = row.querySelector('.item-total').textContent;

        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${name}</td><td>${qty}</td><td>${formatCurrency(price, currency)}</td><td>${total}</td>`;
        previewItems.appendChild(tr);
    });

    const totals = calculateTotals();
    document.getElementById('preview-subtotal').textContent = formatCurrency(totals.subtotal, currency);
    document.getElementById('preview-tax-rate').textContent = totals.taxRate;
    document.getElementById('preview-tax').textContent = formatCurrency(totals.tax, currency);
    document.getElementById('preview-discount-rate').textContent = totals.discountRate;
    document.getElementById('preview-discount').textContent = formatCurrency(totals.discount, currency);
    document.getElementById('preview-total').textContent = formatCurrency(totals.total, currency);

    // Pro features
    const isPro = localStorage.getItem('pro') === 'true';
    document.getElementById('preview-watermark').style.display = isPro ? 'none' : 'block';

    const logo = localStorage.getItem('logo');
    const logoContainer = document.getElementById('preview-logo');
    if (isPro && logo) {
        logoContainer.innerHTML = `<img src="${logo}" alt="Company Logo">`;
    } else {
        logoContainer.innerHTML = '';
    }

    saveDraft();
}

function addItemRow() {
    const tbody = document.getElementById('items-body');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="text" class="item-name" placeholder="Description"></td>
        <td><input type="number" class="item-qty" value="1" min="1" step="0.01"></td>
        <td><input type="number" class="item-price" value="0.00" min="0" step="0.01"></td>
        <td><span class="item-total">${formatCurrency(0)}</span></td>
        <td><button type="button" class="remove-item">Remove</button></td>
    `;
    tbody.appendChild(row);

    row.querySelectorAll('input').forEach(input => input.addEventListener('input', updatePreview));
    row.querySelector('.remove-item').addEventListener('click', () => {
        row.remove();
        updatePreview();
    });

    updatePreview();
}

function generateInvoiceNumber() {
    let num = parseInt(localStorage.getItem('lastInvoiceNumber') || '1000');
    num++;
    localStorage.setItem('lastInvoiceNumber', num);
    return `INV-${num.toString().padStart(4, '0')}`;
}

function saveDraft() {
    const items = Array.from(document.querySelectorAll('#items-body tr')).map(row => ({
        name: row.querySelector('.item-name').value,
        qty: row.querySelector('.item-qty').value,
        price: row.querySelector('.item-price').value
    }));

    const draft = {
        businessName: document.getElementById('business-name').value,
        businessEmail: document.getElementById('business-email').value,
        clientName: document.getElementById('client-name').value,
        invoiceNumber: document.getElementById('invoice-number').value,
        invoiceDate: document.getElementById('invoice-date').value,
        currency: document.getElementById('currency').value,
        tax: document.getElementById('tax').value,
        discount: document.getElementById('discount').value,
        notes: document.getElementById('notes').value,
        items
    };
    localStorage.setItem('invoiceDraft', JSON.stringify(draft));
}

function loadDraft() {
    const draft = JSON.parse(localStorage.getItem('invoiceDraft'));
    const today = new Date().toISOString().split('T')[0];

    document.getElementById('invoice-date').value = today;
    document.getElementById('invoice-number').value = generateInvoiceNumber();

    if (draft) {
        Object.keys(draft).forEach(key => {
            const el = document.getElementById(key.replace(/([A-Z])/g, '-$1').toLowerCase());
            if (el && key !== 'items') el.value = draft[key] || '';
        });

        const tbody = document.getElementById('items-body');
        tbody.innerHTML = '';
        (draft.items || []).forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="text" class="item-name" value="${item.name || ''}"></td>
                <td><input type="number" class="item-qty" value="${item.qty || 1}"></td>
                <td><input type="number" class="item-price" value="${item.price || 0}"></td>
                <td><span class="item-total">${formatCurrency(0)}</span></td>
                <td><button type="button" class="remove-item">Remove</button></td>
            `;
            tbody.appendChild(row);
            row.querySelectorAll('input').forEach(i => i.addEventListener('input', updatePreview));
            row.querySelector('.remove-item').addEventListener('click', () => { row.remove(); updatePreview(); });
        });
    } else {
        addItemRow();
    }
    updatePreview();
}

async function exportToPDF() {
    const element = document.getElementById('preview-content');
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, width, height);
    pdf.save(`invoice_${document.getElementById('invoice-number').value}.pdf`);
}

function checkPro(action) {
    if (localStorage.getItem('pro') === 'true') {
        action();
    } else {
        document.getElementById('upgrade-modal').classList.add('active');
    }
}

// Mobile menu
const hamburger = document.querySelector('.header__hamburger');
const mobileMenu = document.querySelector('.mobile-menu');
const overlay = document.getElementById('mobile-menu-overlay');

function toggleMenu() {
    hamburger.classList.toggle('active');
    mobileMenu.classList.toggle('active');
    overlay.classList.toggle('active');
    document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
}

hamburger.addEventListener('click', toggleMenu);
overlay.addEventListener('click', toggleMenu);
document.querySelectorAll('.mobile-menu__list a, .mobile-menu__upgrade').forEach(el => el.addEventListener('click', toggleMenu));

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadDraft();

    document.querySelectorAll('.editor__form input, .editor__form select, .editor__form textarea')
        .forEach(el => el.addEventListener('input', updatePreview));

    document.getElementById('add-item').addEventListener('click', addItemRow);
    document.getElementById('reset-invoice').addEventListener('click', () => {
        localStorage.removeItem('invoiceDraft');
        document.getElementById('items-body').innerHTML = '';
        loadDraft();
    });

    document.getElementById('download-pdf').addEventListener('click', () => checkPro(exportToPDF));
    document.getElementById('upload-logo').addEventListener('change', e => {
        checkPro(() => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = ev => {
                    localStorage.setItem('logo', ev.target.result);
                    updatePreview();
                };
                reader.readAsDataURL(file);
            }
        });
    });

    document.getElementById('upload-logo-label').addEventListener('click', e => {
        if (localStorage.getItem('pro') !== 'true') {
            e.preventDefault();
            document.getElementById('upgrade-modal').classList.add('active');
        }
    });

    ['upgrade-pro', 'header__upgrade', 'mobile-menu__upgrade'].forEach(id => {
        const btn = document.querySelector(`#${id}`) || document.querySelector(`.${id}`);
        if (btn) btn.addEventListener('click', () => document.getElementById('upgrade-modal').classList.add('active'));
    });

    document.getElementById('simulate-upgrade').addEventListener('click', () => {
        localStorage.setItem('pro', 'true');
        document.getElementById('upgrade-modal').classList.remove('active');
        updatePreview();
    });

    document.getElementById('close-modal').addEventListener('click', () => {
        document.getElementById('upgrade-modal').classList.remove('active');
    });
});

    // Payment Modal
    document.getElementById('open-payment-modal')?.addEventListener('click', () => {
        document.getElementById('payment-modal').classList.add('active');
    });

    document.getElementById('close-payment-modal').addEventListener('click', () => {
        document.getElementById('payment-modal').classList.remove('active');
    });

    // Also open payment modal from header/menu upgrade buttons
    document.querySelectorAll('.header__upgrade, .mobile-menu__upgrade, #upgrade-pro').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('payment-modal').classList.add('active');
        });
    });