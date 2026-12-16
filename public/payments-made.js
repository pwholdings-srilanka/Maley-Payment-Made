'use strict';

const el = id => document.getElementById(id);

function set(id, value) {
  const element = el(id);

  if (element) {
    element.textContent = value == null ? '' : String(value);
  }
}

// ========================================
// NUMBER TO WORDS
// ========================================

function wordsUnder100(n) {
  const a = [
    'Zero', 'One', 'Two', 'Three', 'Four',
    'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen',
    'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];

  const b = [
    '', '', 'Twenty', 'Thirty', 'Forty',
    'Fifty', 'Sixty', 'Seventy',
    'Eighty', 'Ninety'
  ];

  return n < 20
    ? a[n]
    : b[Math.floor(n / 10)] +
      (n % 10 ? '-' + a[n % 10] : '');
}

function numberWords(n) {
  n = Math.floor(Math.abs(n));

  if (n < 100) {
    return wordsUnder100(n);
  }

  if (n < 1000) {
    return wordsUnder100(Math.floor(n / 100)) +
      ' Hundred' +
      (n % 100 ? ' ' + numberWords(n % 100) : '');
  }

  const scales = [
    [1e12, 'Trillion'],
    [1e9, 'Billion'],
    [1e6, 'Million'],
    [1e3, 'Thousand']
  ];

  for (const [size, label] of scales) {
    if (n >= size) {
      return numberWords(Math.floor(n / size)) +
        ' ' + label +
        (n % size ? ' ' + numberWords(n % size) : '');
    }
  }

  return String(n);
}

// ========================================
// CURRENCY SETTINGS
// ========================================

function currencyDigits(currency = '') {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency
    }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}

// ========================================
// AMOUNT IN WORDS
// ========================================

function amountWords(value, currency = '') {
  if (value == null || String(value).trim() === '') {
    return '';
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return '';
  }

  const digits = currencyDigits(currency);
  const scale = 10 ** digits;

  const absolute = Math.round(Math.abs(amount) * scale);
  const whole = Math.floor(absolute / scale);
  const fraction = absolute % scale;

  const prefix = amount < 0 ? 'Minus ' : '';

  if (!fraction) {
    return prefix + numberWords(whole) + ' Only';
  }

  const unit =
    digits === 2 ? 'Cents' :
    digits === 3 ? 'Thousandths' :
    'Fraction';

  return prefix +
    numberWords(whole) +
    ' and ' +
    numberWords(fraction) +
    ' ' + unit +
    ' Only';
}

// ========================================
// DATE FORMAT
// ========================================

function formatDate(value) {
  const text = String(value || '').trim();

  if (!text) {
    return '';
  }

  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (iso) {
    return iso[3] + '/' + iso[2] + '/' + iso[1];
  }

  return text;
}

// ========================================
// AMOUNT FORMAT
// ========================================

function fmt(value, currency = '') {
  if (value == null || String(value).trim() === '') {
    return '';
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return '';
  }

  const digits = currencyDigits(currency);

  return amount.toLocaleString('en-LK', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

// ========================================
// TABLE CELLS
// ========================================

function appendCell(row, value) {
  const td = document.createElement('td');

  td.textContent = value == null ? '' : String(value);

  row.append(td);
}

function addRow(values) {
  const tr = document.createElement('tr');

  values.forEach((value, index) => {
    appendCell(tr, value);

    if (index > 1) {
      tr.lastChild.className = 'money';
    }
  });

  el('lines').append(tr);
}

// ========================================
// DECODE ZOHO DATA
// ========================================

function decodeBase64Json(encoded) {
  let normalized = String(encoded || '').trim();

  try {
    normalized = decodeURIComponent(normalized);
  } catch {}

  normalized = normalized
    .replace(/\s+/g, '+')
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  while (normalized.length % 4) {
    normalized += '=';
  }

  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const jsonText = new TextDecoder('utf-8').decode(bytes);

  return JSON.parse(jsonText);
}

// ========================================
// EDIT HEADER
// ========================================

function setupHeaderEditor(p = {}) {
  const fields = {
    Payee: p.vendor ?? '',
    Bank: p.bank ?? '',
    Memo: p.memo ?? '',
    Date: formatDate(p.date),
    VoucherNo: p.number ?? '',
    Cheque: p.cheque ?? ''
  };

  for (const [key, value] of Object.entries(fields)) {
    const input = el('edit' + key);

    if (!input) {
      set('v' + key, value);
      continue;
    }

    input.value = value;

    input.oninput = () => {
      set('v' + key, input.value);
    };

    input.oninput();
  }

  const editButton = el('editToggleBtn');
  const panel = el('headerEditor');

  if (editButton && panel) {
    editButton.onclick = () => {
      panel.hidden = !panel.hidden;

      set(
        'editToggleBtn',
        panel.hidden ? 'Edit Header' : 'Done Editing'
      );
    };
  }
}

// ========================================
// SIGNATURE SETTINGS
// ========================================

function setupSignatures() {
  const checkbox = el('show');
  const voucher = el('voucher');

  if (!checkbox || !voucher) {
    return;
  }

  function updateSignatures() {
    voucher.classList.toggle('short', !checkbox.checked);
  }

  checkbox.onchange = updateSignatures;

  updateSignatures();
}

// ========================================
// PRINT / SAVE PDF
// ========================================

function setupPrint(isLocal = false) {
  const printButton = el('printBtn');

  if (!printButton) {
    return;
  }

  printButton.onclick = () => {
    if (!isLocal) {
      const payee = el('vPayee').textContent.trim();
      const date = el('vDate').textContent.trim();
      const paymentNo = el('vVoucherNo').textContent.trim();

      if (!payee || !date || !paymentNo) {
        alert(
          'Complete Payee, Date and Payment No in Edit Header.'
        );

        return;
      }
    }

    window.print();
  };
}

// ========================================
// DISPLAY VOUCHER
// ========================================

function showVoucher() {
  if (el('demo')) {
    el('demo').hidden = true;
  }

  el('loading').hidden = true;
  el('voucher').hidden = false;
  el('printToolbar').hidden = false;
}

// ========================================
// LOCAL BLANK VOUCHER
// ========================================

function renderBlankVoucher() {
  document.title = 'Payment Voucher';

  set('toolbarTitle', 'Payment Voucher');

  set('vCompany', '');
  set('vPayee', '');
  set('vBank', '');
  set('vMode', '');
  set('vMemo', '');
  set('vDate', '');
  set('vVoucherNo', '');
  set('vCheque', '');
  set('vRef', '');
  set('vTotal', '');
  set('vWords', '');
  set('vPrepared', '');

  set('totalLabel', 'Total');

  if (el('warning')) {
    el('warning').hidden = true;
  }

  el('lines').replaceChildren();

  addRow(['', '', '', '']);

  setupHeaderEditor();
  setupSignatures();
  setupPrint(true);

  showVoucher();
}

// ========================================
// RENDER ACTUAL ZOHO PAYMENT
// ========================================

function render(p) {
  if (!p || typeof p !== 'object') {
    throw Error('Invalid payment data.');
  }

  const companyName = String(p.company || '').trim();

  const cur = String(p.currency || '')
    .trim()
    .toUpperCase();

  if (!companyName) {
    throw Error('Organization name is missing.');
  }

  if (!/^[A-Z]{3}$/.test(cur)) {
    throw Error('Invalid or missing currency code.');
  }

  if (!p.date) {
    throw Error('Payment date is missing.');
  }

  const scale = 10 ** currencyDigits(cur);

  function units(x) {
    const value = Number(x) * scale;
    const rounded = Math.round(value);

    if (
      x == null ||
      String(x).trim() === '' ||
      !Number.isSafeInteger(rounded) ||
      rounded < 0 ||
      Math.abs(value - rounded) > 0.0001
    ) {
      throw Error(
        'Invalid payment amount or currency precision.'
      );
    }

    return rounded;
  }

  const total = units(p.amount);

  if (!total) {
    throw Error('Check the zero payment in Zoho.');
  }

  // Dynamic organization name

  document.title = companyName + ' - Payment Voucher';

  set('toolbarTitle', companyName + ' - Payment Voucher');

  set('vCompany', companyName.toUpperCase());

  // Payment details

  setupHeaderEditor(p);

  set('vMode', p.mode);
  set('vRef', p.ref);

  // Total and amount in words

  set('vTotal', fmt(p.amount, cur));
  set('totalLabel', 'Total ' + cur);
  set('vWords', amountWords(p.amount, cur));

  const notes = [];

  if (!p.bank || !p.vendor || !p.number) {
    notes.push(
      'Check Payee, Bank and Payment No in Edit Header.'
    );
  }

  // Bill details

  const rows = Array.isArray(p.rows) ? p.rows : [];

  el('lines').replaceChildren();

  const validRows =
    rows.length > 0 &&
    rows.every(
      bill =>
        bill.amount != null &&
        String(bill.amount).trim() !== ''
    );

  const allocatedTotal = validRows
    ? rows.reduce(
        (sum, bill) => sum + units(bill.amount),
        0
      )
    : 0;

  if (validRows && allocatedTotal === total) {
    for (const bill of rows) {
      if (units(bill.amount) <= 0) {
        continue;
      }

      const billAmount =
        bill.total == null || bill.total === ''
          ? ''
          : fmt(units(bill.total) / scale, cur);

      addRow([
        formatDate(bill.date),
        bill.bill ?? '',
        billAmount,
        fmt(bill.amount, cur)
      ]);
    }
  } else {
    // Payment summary when bill details are unavailable

    notes.push(
      'Bill allocations unavailable or different from amount paid. ' +
      'Payment summary only. Check Zoho before signing.'
    );

    const headers = [
      'Payment Date',
      'Description',
      'Reference',
      'Payment'
    ];

    document
      .querySelectorAll('.payment-table th')
      .forEach((th, index) => {
        th.textContent = headers[index] || '';
      });

    addRow([
      formatDate(p.date),
      'Vendor payment',
      p.ref ?? '',
      fmt(p.amount, cur)
    ]);

    const dateInput = el('editDate');

    if (dateInput) {
      dateInput.addEventListener('input', () => {
        const firstCell = el('lines').querySelector('td');

        if (firstCell) {
          firstCell.textContent = dateInput.value;
        }
      });
    }
  }

  // Bank charges

  if (Number(p.charges) > 0) {
    const line = document.createElement('div');

    line.style.textAlign = 'right';

    line.textContent =
      'Bank charges (separate)  ' +
      cur + ' ' +
      fmt(units(p.charges) / scale, cur);

    document.querySelector('.summary').after(line);
  }

  // Display warnings

  if (el('warning')) {
    set('warning', notes.join(' '));

    el('warning').hidden = notes.length === 0;
  }

  // Toolbar controls

  setupSignatures();
  setupPrint(false);

  showVoucher();
}

// ========================================
// INITIALIZE APPLICATION
// ========================================

try {
  const params = new URLSearchParams(
    window.location.hash.slice(1)
  );

  const data = params.get('data');

  const isLocal =
    window.location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(
      window.location.hostname
    );

  if (data) {
    // Actual data received from Zoho Books

    const paymentData = decodeBase64Json(data);

    if (window.location.protocol === 'https:') {
      history.replaceState(
        null,
        '',
        window.location.pathname
      );
    }

    render(paymentData);

  } else if (
    isLocal &&
    !window.location.hash &&
    !window.location.search
  ) {
    // Empty local voucher without sample data

    renderBlankVoucher();

  } else {
    throw Error(
      'Open this voucher from Payments Made in Zoho Books.'
    );
  }

} catch (error) {
  if (el('voucher')) {
    el('voucher').hidden = true;
  }

  if (el('printToolbar')) {
    el('printToolbar').hidden = true;
  }

  if (el('loading')) {
    el('loading').hidden = false;
  }

  set(
    'loading',
    error instanceof SyntaxError
      ? 'Invalid voucher data. Reopen from Zoho Books.'
      : error.message
  );

  console.error(error);
}