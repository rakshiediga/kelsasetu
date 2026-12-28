import type { Booking } from '../types';
import { formatCurrency } from '../data/store';

/**
 * Opens a clean, print-ready Booking Invoice / Payment Receipt window.
 * Users can print it or choose "Save as PDF" on desktop & Android Chrome.
 */
export function openBookingReceipt(booking: Booking): void {
  const win = window.open('', '_blank', 'width=720,height=840');
  if (!win) {
    window.print();
    return;
  }

  const paidBadge =
    booking.paymentStatus === 'paid'
      ? '<span style="background:#d1fae5;color:#065f46;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;">PAID ONLINE</span>'
      : booking.paymentStatus === 'refunded'
      ? '<span style="background:#ffe4e6;color:#9f1239;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;">REFUNDED</span>'
      : '<span style="background:#fef3c7;color:#92400e;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;">PAY AFTER WORK</span>';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>KelsaSetu Receipt - ${booking.id}</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
    .card { max-width: 620px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
    .head { background: linear-gradient(135deg, #0d9488, #059669); color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { font-size: 12px; opacity: 0.9; margin-top: 2px; }
    .body { padding: 24px 28px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; font-size: 13px; }
    .label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.04em; margin-bottom: 3px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th, td { padding: 10px 0; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th:last-child, td:last-child { text-align: right; }
    .total td { border-bottom: none; font-size: 17px; font-weight: 800; color: #0f766e; padding-top: 14px; }
    .foot { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 28px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; align-items: center; }
    .btn { background: #0f172a; color: #fff; border: none; padding: 10px 18px; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 13px; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div>
        <div class="brand">KelsaSetu · ಕೆಲಸಸೇತು</div>
        <div class="sub">Booking Invoice & Payment Receipt</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:11px;opacity:0.85;">BOOKING ID</div>
        <div style="font-size:18px;font-weight:800;">${booking.id}</div>
      </div>
    </div>
    <div class="body">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <div style="font-size:13px;color:#475569;">Status: <strong style="text-transform:capitalize;color:#0f172a;">${booking.status.replace('_', ' ')}</strong></div>
        ${paidBadge}
      </div>
      <div class="grid">
        <div><div class="label">Customer</div><strong>${booking.customerName}</strong><br/>+91 ${booking.customerPhone}</div>
        <div><div class="label">Service Worker</div><strong>${booking.workerName}</strong><br/>${booking.location}</div>
        <div><div class="label">Service Address</div>${booking.address}</div>
        <div><div class="label">Schedule</div>${booking.scheduledDate} at <strong>${booking.scheduledTime}</strong></div>
      </div>
      <table>
        <thead><tr><th>Description</th><th>Amount</th></tr></thead>
        <tbody>
          <tr><td>${booking.serviceTitle} (Worker Visit Charge)</td><td>${formatCurrency(booking.baseAmount)}</td></tr>
          <tr><td>Platform & Protection Fee (10%)</td><td>${formatCurrency(booking.platformFee)}</td></tr>
          <tr class="total"><td>Total Amount</td><td>${formatCurrency(booking.totalAmount)}</td></tr>
        </tbody>
      </table>
      <div style="margin-top:18px;font-size:12px;color:#64748b;background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;">
        Payment Method: <strong style="text-transform:uppercase;color:#0f172a;">${booking.paymentMethod}</strong>
        ${booking.transactionId ? ` &nbsp;·&nbsp; Transaction ID: <strong style="color:#0f172a;">${booking.transactionId}</strong>` : ''}
      </div>
    </div>
    <div class="foot">
      <span>Thank you for choosing KelsaSetu!</span>
      <button class="btn no-print" onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
