// Helper utilities for BanchaKlang (works directly over file:// and http://)

window.BKHelpers = (function () {
  function formatCurrency(num) {
    return new Intl.NumberFormat('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(num) || 0);
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getNowTimestamp() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
  }

  function addDaysISO(dateStr, days) {
    const base = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
    if (isNaN(base.getTime())) return getTodayISO();
    base.setDate(base.getDate() + Number(days || 0));
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Convert number to Thai Baht text (e.g., 18511.50 -> "หนึ่งหมื่นแปดพันห้าร้อยสิบเอ็ดบาทห้าสิบสตางค์")
  function numberToThaiBahtText(amount) {
    const num = Number(amount);
    if (isNaN(num) || num === 0) return 'ศูนย์บาทถ้วน';
    const isNegative = num < 0;
    const abs = Math.abs(num);
    const fixed = abs.toFixed(2);
    const [intPart, decPart] = fixed.split('.');

    const digits = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
    const positions = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

    function readInteger(str) {
      if (!str || /^0+$/.test(str)) return '';
      if (str.length > 6) {
        const left = str.slice(0, str.length - 6);
        const right = str.slice(str.length - 6);
        return readInteger(left) + 'ล้าน' + readInteger(right);
      }
      let result = '';
      const len = str.length;
      for (let i = 0; i < len; i++) {
        const n = parseInt(str[i], 10);
        const pos = len - i - 1;
        if (n === 0) continue;
        if (pos === 0 && n === 1 && len > 1) {
          result += 'เอ็ด';
        } else if (pos === 1 && n === 2) {
          result += 'ยี่สิบ';
        } else if (pos === 1 && n === 1) {
          result += 'สิบ';
        } else {
          result += digits[n] + positions[pos];
        }
      }
      return result;
    }

    let text = isNegative ? 'ลบ' : '';
    const bahtText = readInteger(intPart);
    text += (bahtText || 'ศูนย์') + 'บาท';

    if (decPart === '00') {
      text += 'ถ้วน';
    } else {
      text += readInteger(decPart) + 'สตางค์';
    }
    return text;
  }

  function formatDocNumber(docSettings, type, seqOverride) {
    const settings = docSettings || window.INITIAL_DOC_SETTINGS;
    const prefix = (settings.prefixes && settings.prefixes[type]) || type;
    const sep = settings.separator !== undefined ? settings.separator : '-';
    const digits = Math.max(2, Math.min(6, Number(settings.digits) || 3));
    const seq = seqOverride !== undefined ? seqOverride : ((settings.nextSeq && settings.nextSeq[type]) || 1);

    const today = getTodayISO(); // YYYY-MM-DD
    const yyyy = today.slice(0, 4);
    const yy = today.slice(2, 4);
    const mm = today.slice(5, 7);

    let dateToken = '';
    if (settings.dateFormat === 'YYYYMM') dateToken = `${yyyy}${mm}`;
    else if (settings.dateFormat === 'YYMM') dateToken = `${yy}${mm}`;
    else if (settings.dateFormat === 'YYYY') dateToken = `${yyyy}`;

    const seqStr = String(seq).padStart(digits, '0');
    return dateToken ? `${prefix}${sep}${dateToken}${sep}${seqStr}` : `${prefix}${sep}${seqStr}`;
  }

  function calcDocTotals(doc) {
    const items = (doc && doc.items) || [];
    const subTotal = items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.price || 0), 0);
    const totalCost = items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.cost || 0), 0);
    let vat = 0;
    let grandTotal = subTotal;
    if (doc && doc.vatType === 'แยก VAT 7%') {
      vat = subTotal * 0.07;
      grandTotal = subTotal + vat;
    } else if (doc && doc.vatType === 'รวม VAT 7%') {
      vat = subTotal - subTotal / 1.07;
      grandTotal = subTotal;
    }
    const netRevenue = doc && doc.vatType === 'รวม VAT 7%' ? subTotal / 1.07 : subTotal;
    const netProfit = netRevenue - totalCost;
    return { subTotal, vat, grandTotal, totalCost, netRevenue, netProfit };
  }

  function calcDocTracking(doc) {
    const totals = calcDocTotals(doc);
    const totalPacks = ((doc && doc.items) || []).reduce((s, i) => s + Number(i.qty || 0), 0);
    const deliveredPacks = Math.min(totalPacks, Math.max(0, Number(doc && doc.deliveredPacks) || 0));
    const remainingPacks = Math.max(0, totalPacks - deliveredPacks);

    const grandTotal = Number(totals.grandTotal) || 0;
    const paidAmount = Math.min(grandTotal, Math.max(0, Number(doc && doc.paidAmount) || 0));
    const remainingPayment = Math.max(0, Number((grandTotal - paidAmount).toFixed(2)));

    const deliveryPct = totalPacks > 0 ? Math.round((deliveredPacks / totalPacks) * 100) : 0;
    const paymentPct = grandTotal > 0 ? Math.round((paidAmount / grandTotal) * 100) : 0;

    return {
      ...totals,
      totalPacks,
      deliveredPacks,
      remainingPacks,
      paidAmount,
      remainingPayment,
      deliveryPct,
      paymentPct
    };
  }

  const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const THAI_MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

  function getMonthKey(dateStr) {
    return String(dateStr || '').slice(0, 7); // YYYY-MM
  }

  function shiftMonth(ym, deltaMonths) {
    const parts = String(ym || getTodayISO().slice(0, 7)).split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const d = new Date(year, month + deltaMonths, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function formatThaiMonth(ym, full = false) {
    const parts = String(ym || '').split('-');
    if (parts.length < 2) return ym || '-';
    const year = parts[0];
    const mIdx = parseInt(parts[1], 10) - 1;
    const mName = (full ? THAI_MONTHS_FULL[mIdx] : THAI_MONTHS_SHORT[mIdx]) || parts[1];
    return `${mName} ${year}`;
  }

  function formatThaiShortDate(iso) {
    const parts = String(iso || '').split('-');
    if (parts.length < 3) return iso || '-';
    const day = parseInt(parts[2], 10);
    const mIdx = parseInt(parts[1], 10) - 1;
    return `${day} ${THAI_MONTHS_SHORT[mIdx] || parts[1]}`;
  }

  function isBilledDoc(d) {
    if (!d || String(d.status || '').includes('ยกเลิก')) return false;
    return (
      d.type === 'REC' ||
      d.type === 'INV' ||
      Boolean(d.receiptIssued) ||
      Boolean(d.invConfirmed) ||
      d.workflowPath === 'REC_FIRST'
    );
  }

  function calcPeriodStats(documents, returns, dateMatcher) {
    const billedDocs = (documents || []).filter(d => isBilledDoc(d) && dateMatcher(d.date));
    let revenue = 0;
    let cogs = 0;
    let grandTotal = 0;
    billedDocs.forEach(d => {
      const t = calcDocTotals(d);
      revenue += t.netRevenue;
      cogs += t.totalCost;
      grandTotal += t.grandTotal;
    });
    const periodReturns = (returns || []).filter(r => dateMatcher(r.date));
    const damagedLoss = periodReturns.reduce((s, r) => s + (Number(r.lossAmount) || 0), 0);
    const grossProfit = revenue - cogs;
    const netProfit = grossProfit - damagedLoss;
    return {
      docCount: billedDocs.length,
      revenue,
      cogs,
      grossProfit,
      damagedLoss,
      netProfit,
      grandTotal,
      docs: billedDocs
    };
  }

  function calcChangePct(current, previous) {
    const diff = current - previous;
    if (previous === 0) {
      if (current === 0) return { diff: 0, pct: 0, direction: 'flat' };
      return { diff, pct: 100, direction: 'up' };
    }
    const pct = Number(((diff / previous) * 100).toFixed(1));
    const direction = diff > 0.005 ? 'up' : diff < -0.005 ? 'down' : 'flat';
    return { diff, pct, direction };
  }

  function buildSalesAnalytics(documents, returns) {
    const todayISO = getTodayISO();
    const yesterdayISO = addDaysISO(todayISO, -1);
    const thisMonthKey = getMonthKey(todayISO);
    const lastMonthKey = shiftMonth(thisMonthKey, -1);

    const today = calcPeriodStats(documents, returns, d => d === todayISO);
    const yesterday = calcPeriodStats(documents, returns, d => d === yesterdayISO);
    const dailyDelta = calcChangePct(today.revenue, yesterday.revenue);

    const thisMonth = calcPeriodStats(documents, returns, d => getMonthKey(d) === thisMonthKey);
    const lastMonth = calcPeriodStats(documents, returns, d => getMonthKey(d) === lastMonthKey);
    const monthlyDelta = calcChangePct(thisMonth.revenue, lastMonth.revenue);

    // Last 7 days series (oldest -> newest)
    const last7Days = [];
    for (let offset = -6; offset <= 0; offset++) {
      const iso = addDaysISO(todayISO, offset);
      const stats = calcPeriodStats(documents, returns, d => d === iso);
      const prevStats = last7Days.length > 0 ? last7Days[last7Days.length - 1] : null;
      last7Days.push({
        date: iso,
        shortLabel: offset === 0 ? 'วันนี้' : offset === -1 ? 'เมื่อวาน' : formatThaiShortDate(iso),
        fullLabel: formatThaiShortDate(iso),
        ...stats,
        changeFromPrev: prevStats ? calcChangePct(stats.revenue, prevStats.revenue) : null
      });
    }

    // All dates that have billed documents (sorted newest first)
    const dateSet = new Set([todayISO, yesterdayISO]);
    (documents || []).forEach(d => {
      if (isBilledDoc(d) && d.date) {
        dateSet.add(d.date);
      }
    });
    const sortedDatesAsc = Array.from(dateSet).sort();
    const dailyAsc = sortedDatesAsc.map((iso, idx) => {
      const stats = calcPeriodStats(documents, returns, d => d === iso);
      return { date: iso, ...stats };
    });
    const allDailyRows = dailyAsc
      .map((row, idx) => ({
        ...row,
        changeFromPrev: idx > 0 ? calcChangePct(row.revenue, dailyAsc[idx - 1].revenue) : null
      }))
      .reverse();

    // Last 6 months series (oldest -> newest)
    const last6Months = [];
    for (let mOffset = -5; mOffset <= 0; mOffset++) {
      const mk = shiftMonth(thisMonthKey, mOffset);
      const stats = calcPeriodStats(documents, returns, d => getMonthKey(d) === mk);
      const prev = last6Months.length > 0 ? last6Months[last6Months.length - 1] : null;
      last6Months.push({
        monthKey: mk,
        shortLabel: formatThaiMonth(mk, false),
        fullLabel: formatThaiMonth(mk, true),
        isCurrent: mOffset === 0,
        ...stats,
        changeFromPrev: prev ? calcChangePct(stats.revenue, prev.revenue) : null
      });
    }

    const activeMonths = last6Months.filter(m => m.revenue > 0);
    let bestMonth = null;
    let worstMonth = null;
    activeMonths.forEach(m => {
      if (!bestMonth || m.revenue > bestMonth.revenue) bestMonth = m;
      if (!worstMonth || m.revenue < worstMonth.revenue) worstMonth = m;
    });

    const dippedMonths = last6Months.filter(m => m.changeFromPrev && m.changeFromPrev.direction === 'down');

    return {
      todayISO,
      yesterdayISO,
      thisMonthKey,
      lastMonthKey,
      today,
      yesterday,
      dailyDelta,
      thisMonth,
      lastMonth,
      monthlyDelta,
      last7Days,
      allDailyRows,
      last6Months,
      bestMonth,
      worstMonth,
      dippedMonths
    };
  }

  function exportReportCSV(rows, mode) {
    const isMonthly = mode === 'monthly';
    const headers = [
      isMonthly ? 'เดือน' : 'วันที่',
      'จำนวนบิล',
      'ยอดขายสุทธิ (บาท)',
      'ต้นทุนสินค้า (บาท)',
      'ต้นทุนของเสีย (บาท)',
      'กำไรสุทธิ (บาท)',
      'เปลี่ยนแปลงเทียบช่วงก่อน (%)'
    ];
    const escapeCell = (val) => `"${String(val === undefined || val === null ? '' : val).replace(/"/g, '""')}"`;
    const body = (rows || []).map(r =>
      [
        isMonthly ? r.fullLabel : r.date,
        r.docCount,
        r.revenue.toFixed(2),
        r.cogs.toFixed(2),
        r.damagedLoss.toFixed(2),
        r.netProfit.toFixed(2),
        r.changeFromPrev ? `${r.changeFromPrev.pct}%` : '-'
      ]
        .map(escapeCell)
        .join(',')
    );
    const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...body].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `banchaklang-${mode}-report-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportAuditLogsCSV(logs) {
    const headers = ['รหัส', 'วัน-เวลา', 'สิทธิ์ผู้ใช้งาน', 'ผู้ดำเนินการ', 'หมวดหมู่', 'การกระทำ', 'รายละเอียด'];
    const escapeCell = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = (logs || []).map(l =>
      [l.id, l.timestamp, l.roleName, l.user, l.category, l.action, l.detail].map(escapeCell).join(',')
    );
    const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `banchaklang-audit-log-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return {
    formatCurrency,
    getTodayISO,
    getNowTimestamp,
    addDaysISO,
    getMonthKey,
    shiftMonth,
    formatThaiMonth,
    formatThaiShortDate,
    numberToThaiBahtText,
    formatDocNumber,
    calcDocTotals,
    calcDocTracking,
    isBilledDoc,
    calcPeriodStats,
    calcChangePct,
    buildSalesAnalytics,
    exportReportCSV,
    exportAuditLogsCSV
  };
})();
