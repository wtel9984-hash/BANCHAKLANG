// บัญชาคลัง (BanchaKlang) - ระบบจัดการสต็อกและเอกสารธุรกิจเครื่องเขียน
// Core Application Logic

(function () {
  const STORAGE_KEY = 'banchaklang_stationery_db_v1';

  // Load or initialize state
  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.products && parsed.documents) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not load saved state:', e);
    }
    return JSON.parse(JSON.stringify(window.BANCHAKLANG_DEFAULT_DATA));
  }

  let db = loadInitialState();

  const uiState = {
    isLoggedIn: true,
    currentRoleId: 'executive', // executive | sales | inventory
    enforceRoleFilter: false,
    activeTab: 'dashboard', // dashboard | documents | crm | inventory | reports | system
    docTypeFilter: 'ALL', // ALL | QT | DO | INV | REC
    docSearchQuery: '',
    invSearchQuery: '',
    invCategoryFilter: 'ALL',
    previewDocId: null,
    activeModal: null, // 'createDoc' | 'createReq' | 'createCustomer' | 'createReturn' | 'createProduct' | 'login'
    draftDocItems: [
      { productId: 'ST-PAP-001', qty: 5 },
    ],
    lastBackupTime: '2026-11-15 02:00 น. (อัตโนมัติรายวัน)',
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Could not save state:', e);
    }
  }

  function formatCurrency(num) {
    return Number(num || 0).toLocaleString('th-TH', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }

  function getCurrentRole() {
    return db.roles.find((r) => r.id === uiState.currentRoleId) || db.roles[0];
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const colors =
      type === 'error'
        ? 'bg-rose-600 text-white border-rose-700'
        : type === 'warning'
        ? 'bg-amber-600 text-white border-amber-700'
        : 'bg-slate-900 text-white border-slate-700';

    const toast = document.createElement('div');
    toast.className = `toast-enter flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-xs md:text-sm font-medium ${colors}`;
    toast.innerHTML = `
      <span class="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0"></span>
      <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 4200);
  }

  // Financial Helper for a single document
  function calcDocTotals(doc) {
    const subTotal = (doc.items || []).reduce((sum, item) => sum + Number(item.qty) * Number(item.unitPrice), 0);
    const totalCost = (doc.items || []).reduce((sum, item) => sum + Number(item.qty) * Number(item.unitCost), 0);
    const vatAmount = doc.includeVat ? subTotal * 0.07 : 0;
    const grandTotal = subTotal + vatAmount;
    const grossProfit = subTotal - totalCost;
    return { subTotal, totalCost, vatAmount, grandTotal, grossProfit };
  }

  // Real-time KPI & Financial Summary across entire database
  function computeKPIs() {
    const activeSoldDocs = db.documents.filter(
      (d) => d.status !== 'cancelled' && (d.type === 'DO' || d.type === 'REC') && d.stockDeducted
    );

    let totalRevenueExVat = 0;
    let totalVatCollected = 0;
    let totalCOGS = 0;

    activeSoldDocs.forEach((doc) => {
      const fin = calcDocTotals(doc);
      totalRevenueExVat += fin.subTotal;
      totalVatCollected += fin.vatAmount;
      totalCOGS += fin.totalCost;
    });

    const damagedLoss = db.returns
      .filter((r) => r.actionType === 'damaged')
      .reduce((sum, r) => sum + Number(r.costImpact || 0), 0);

    const grossProfit = totalRevenueExVat - totalCOGS;
    const netProfit = grossProfit - damagedLoss;

    const totalStockPacks = db.products.reduce((s, p) => s + Number(p.stockPacks), 0);
    const totalInventoryCostValue = db.products.reduce(
      (s, p) => s + Number(p.stockPacks) * Number(p.costPerPack),
      0
    );
    const totalInventorySaleValue = db.products.reduce(
      (s, p) => s + Number(p.stockPacks) * Number(p.pricePerPack),
      0
    );
    const lowStockItems = db.products.filter((p) => Number(p.stockPacks) <= Number(p.minAlertPacks));

    return {
      totalRevenueExVat,
      totalVatCollected,
      totalRevenueIncVat: totalRevenueExVat + totalVatCollected,
      totalCOGS,
      damagedLoss,
      grossProfit,
      netProfit,
      totalStockPacks,
      totalInventoryCostValue,
      totalInventorySaleValue,
      lowStockItems,
    };
  }

  // ================= ACTIONS =================

  window.appActions = {
    switchTab(tabId) {
      const role = getCurrentRole();
      if (uiState.enforceRoleFilter && !role.allowedTabs.includes(tabId)) {
        showToast(`สิทธิ์ "${role.name}" ไม่สามารถเข้าถึงเมนูนี้ได้ (ปิดโหมดจำกัดสิทธิ์เพื่อดูทุกหน้า)`, 'warning');
        return;
      }
      uiState.activeTab = tabId;
      renderApp();
    },

    switchRole(roleId) {
      uiState.currentRoleId = roleId;
      const role = getCurrentRole();
      if (uiState.enforceRoleFilter && !role.allowedTabs.includes(uiState.activeTab)) {
        uiState.activeTab = role.allowedTabs[0];
      }
      showToast(`สลับผู้ใช้งานเป็น: ${role.userName} (${role.name})`);
      renderApp();
    },

    toggleEnforceRole() {
      uiState.enforceRoleFilter = !uiState.enforceRoleFilter;
      const role = getCurrentRole();
      if (uiState.enforceRoleFilter && !role.allowedTabs.includes(uiState.activeTab)) {
        uiState.activeTab = role.allowedTabs[0];
      }
      showToast(
        uiState.enforceRoleFilter
          ? `เปิดโหมดจำกัดหน้าจอตามสิทธิ์ "${role.name}" แล้ว`
          : 'เปิดโหมดแสดงทุกเมนู (สำหรับผู้ตรวจรับงาน UAT)'
      );
      renderApp();
    },

    openModal(modalName) {
      uiState.activeModal = modalName;
      if (modalName === 'createDoc') {
        uiState.draftDocItems = [{ productId: db.products[0]?.id || 'ST-PAP-001', qty: 5 }];
      }
      renderApp();
    },

    closeModal() {
      uiState.activeModal = null;
      uiState.previewDocId = null;
      renderApp();
    },

    setDocFilter(type) {
      uiState.docTypeFilter = type;
      renderApp();
    },

    setDocSearch(val) {
      uiState.docSearchQuery = val;
      renderApp();
    },

    setInvSearch(val) {
      uiState.invSearchQuery = val;
      renderApp();
    },

    setInvCategory(cat) {
      uiState.invCategoryFilter = cat;
      renderApp();
    },

    openDocPreview(docId) {
      uiState.previewDocId = docId;
      renderApp();
    },

    printCurrentDoc() {
      window.print();
    },

    // Draft Document Multi-item Rows
    addDraftDocItemRow() {
      this.syncDraftItemsFromDOM();
      uiState.draftDocItems.push({
        productId: db.products[0]?.id || 'ST-PAP-001',
        qty: 2,
      });
      this.rerenderDraftItemsArea();
    },

    removeDraftDocItemRow(idx) {
      this.syncDraftItemsFromDOM();
      if (uiState.draftDocItems.length <= 1) return;
      uiState.draftDocItems.splice(idx, 1);
      this.rerenderDraftItemsArea();
    },

    syncDraftItemsFromDOM() {
      const rows = document.querySelectorAll('.draft-item-row');
      if (!rows.length) return;
      const updated = [];
      rows.forEach((row) => {
        const prodSelect = row.querySelector('.draft-prod-select');
        const qtyInput = row.querySelector('.draft-qty-input');
        if (prodSelect && qtyInput) {
          updated.push({
            productId: prodSelect.value,
            qty: Math.max(1, Number(qtyInput.value) || 1),
          });
        }
      });
      if (updated.length) {
        uiState.draftDocItems = updated;
      }
    },

    rerenderDraftItemsArea() {
      const container = document.getElementById('draft-doc-items-container');
      if (!container) return;
      container.innerHTML = renderDraftDocItemsHTML();
    },

    // Submit New Document (QT / DO / INV / REC)
    submitCreateDocument(event) {
      event.preventDefault();
      this.syncDraftItemsFromDOM();

      const form = event.target;
      const type = form.docType.value;
      const customerId = form.customerId.value;
      const splitMode = form.splitMode.value;
      const includeVat = form.includeVat.checked;

      const customer = db.customers.find((c) => c.id === customerId) || db.customers[0];

      const typeNames = {
        QT: 'ใบเสนอราคา (Quotation)',
        DO: 'ใบส่งของ (Delivery Order)',
        INV: 'ใบแจ้งหนี้ (Invoice)',
        REC: 'ใบเสร็จรับเงิน/ใบกำกับภาษี (Receipt/Tax Invoice)',
      };

      const shouldDeductStock = type === 'DO' || type === 'REC';

      // Aggregate requested items by productId
      const docItems = [];
      for (const draft of uiState.draftDocItems) {
        const p = db.products.find((prod) => prod.id === draft.productId);
        if (!p) continue;
        const qty = Math.max(1, Number(draft.qty) || 1);
        if (shouldDeductStock && p.stockPacks < qty) {
          showToast(
            `สต็อกสินค้า "${p.name}" ไม่เพียงพอ! (คงเหลือ ${p.stockPacks} ${p.packUnit} แต่ต้องการตัด ${qty})`,
            'error'
          );
          return;
        }
        docItems.push({
          productId: p.id,
          name: p.name,
          packUnit: p.packUnit,
          qty: qty,
          unitPrice: p.pricePerPack,
          unitCost: p.costPerPack,
        });
      }

      if (shouldDeductStock) {
        docItems.forEach((item) => {
          const targetProd = db.products.find((p) => p.id === item.productId);
          if (targetProd) {
            targetProd.stockPacks = Math.max(0, Number(targetProd.stockPacks) - Number(item.qty));
          }
        });
      }

      const seq = String(db.documents.length + 1).padStart(3, '0');
      const newDocId = `${type}-202611-${seq}`;
      const role = getCurrentRole();

      const newDoc = {
        id: newDocId,
        type,
        typeName: typeNames[type],
        refDocId: '-',
        customerId: customer.id,
        customerName: customer.name,
        date: '2026-11-15',
        status: type === 'REC' ? 'completed' : type === 'DO' ? 'approved' : 'pending',
        statusLabel: shouldDeductStock
          ? 'ออกเอกสารและตัดสต็อกแบบแพ็กแล้ว'
          : 'รอดำเนินการขั้นถัดไป',
        includeVat,
        splitMode,
        stockDeducted: shouldDeductStock,
        createdBy: `${role.userName} (${role.id.toUpperCase()})`,
        items: docItems,
      };

      db.documents.unshift(newDoc);
      saveState();
      uiState.activeModal = null;
      uiState.activeTab = 'documents';
      showToast(
        `สร้างเอกสาร ${newDocId} สำเร็จ${shouldDeductStock ? ' พร้อมตัดสต็อกแบบแพ็กเรียบร้อยแล้ว' : ''}`
      );
      renderApp();
    },

    // Convert Document to Next Step in Workflow (QT -> DO -> INV -> REC)
    advanceDocumentWorkflow(docId) {
      const sourceDoc = db.documents.find((d) => d.id === docId);
      if (!sourceDoc || sourceDoc.status === 'cancelled') return;

      const nextTypeMap = {
        QT: 'DO',
        DO: 'INV',
        INV: 'REC',
      };
      const nextType = nextTypeMap[sourceDoc.type];
      if (!nextType) return;

      const typeNames = {
        DO: 'ใบส่งของ (Delivery Order)',
        INV: 'ใบแจ้งหนี้ (Invoice)',
        REC: 'ใบเสร็จรับเงิน/ใบกำกับภาษี (Receipt/Tax Invoice)',
      };

      // Deduct stock if transitioning QT -> DO (and stock wasn't deducted yet)
      let deductNow = false;
      if (nextType === 'DO') {
        for (const item of sourceDoc.items) {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod && prod.stockPacks < item.qty) {
            showToast(
              `ไม่สามารถออกใบส่งของได้: สต็อก "${prod.name}" เหลือ ${prod.stockPacks} แพ็ก (ต้องการ ${item.qty})`,
              'error'
            );
            return;
          }
        }
        sourceDoc.items.forEach((item) => {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod) {
            prod.stockPacks -= Number(item.qty);
          }
        });
        deductNow = true;
      }

      sourceDoc.status = 'approved';
      sourceDoc.statusLabel = `ส่งต่อเป็น ${nextType} แล้ว`;

      const seq = String(db.documents.length + 1).padStart(3, '0');
      const newDocId = `${nextType}-202611-${seq}`;
      const role = getCurrentRole();

      const nextDoc = {
        id: newDocId,
        type: nextType,
        typeName: typeNames[nextType],
        refDocId: sourceDoc.id,
        customerId: sourceDoc.customerId,
        customerName: sourceDoc.customerName,
        date: '2026-11-15',
        status: nextType === 'REC' ? 'completed' : 'pending',
        statusLabel:
          nextType === 'DO'
            ? 'ส่งมอบสินค้า (ตัดสต็อกแบบแพ็กแล้ว)'
            : nextType === 'INV'
            ? 'รอรับชำระเงินจากลูกค้า'
            : 'รับชำระเงินครบถ้วนแล้ว',
        includeVat: sourceDoc.includeVat,
        splitMode: sourceDoc.splitMode,
        stockDeducted: deductNow,
        createdBy: `${role.userName}`,
        items: JSON.parse(JSON.stringify(sourceDoc.items)),
      };

      db.documents.unshift(nextDoc);
      saveState();
      showToast(
        `สร้าง ${newDocId} จากเอกสาร ${sourceDoc.id} สำเร็จ${
          deductNow ? ' (ระบบตัดสต็อกสินค้าตามจำนวนแพ็กอัตโนมัติ)' : ''
        }`
      );
      renderApp();
    },

    // Cancel Document + Automatic Stock Restoration (Requirement #9.3)
    cancelDocumentWithAutoRestock(docId) {
      const targetDoc = db.documents.find((d) => d.id === docId);
      if (!targetDoc || targetDoc.status === 'cancelled') return;

      let restoredSummary = [];
      if (targetDoc.stockDeducted) {
        targetDoc.items.forEach((item) => {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod) {
            prod.stockPacks = Number(prod.stockPacks) + Number(item.qty);
            restoredSummary.push(`${prod.id} (+${item.qty})`);
          }
        });
      }

      targetDoc.status = 'cancelled';
      targetDoc.statusLabel = targetDoc.stockDeducted
        ? 'ยกเลิกเอกสาร (คืนสต็อกอัตโนมัติแล้ว)'
        : 'ยกเลิกเอกสารแล้ว';
      targetDoc.stockDeducted = false;

      saveState();
      if (restoredSummary.length > 0) {
        showToast(
          `ยกเลิก ${docId} สำเร็จ! ระบบคืนสต็อกอัตโนมัติ: ${restoredSummary.join(', ')}`,
          'warning'
        );
      } else {
        showToast(`ยกเลิกเอกสาร ${docId} เรียบร้อยแล้ว`, 'warning');
      }
      renderApp();
    },

    // Convert Customer Requirement -> Quotation (QT)
    convertRequirementToQT(reqId) {
      const req = db.requirements.find((r) => r.id === reqId);
      if (!req) return;

      const prod =
        db.products.find((p) => p.id === req.recommendedProductId) || db.products[0];
      const qty = Number(req.recommendedQty) || 10;
      const seq = String(db.documents.length + 1).padStart(3, '0');
      const newQtId = `QT-202611-${seq}`;
      const role = getCurrentRole();

      const newQt = {
        id: newQtId,
        type: 'QT',
        typeName: 'ใบเสนอราคา (Quotation)',
        refDocId: req.id,
        customerId: req.customerId,
        customerName: req.customerName,
        date: '2026-11-15',
        status: 'pending',
        statusLabel: `สร้างจากความต้องการลูกค้า (${req.id})`,
        includeVat: true,
        splitMode: req.deliveryMode,
        stockDeducted: false,
        createdBy: `${role.userName}`,
        items: [
          {
            productId: prod.id,
            name: prod.name,
            packUnit: prod.packUnit,
            qty: qty,
            unitPrice: prod.pricePerPack,
            unitCost: prod.costPerPack,
          },
        ],
      };

      req.status = 'quoted';
      req.linkedDocId = newQtId;
      db.documents.unshift(newQt);
      saveState();

      uiState.activeTab = 'documents';
      showToast(`สร้างใบเสนอราคา ${newQtId} จากความต้องการ ${req.id} สำเร็จ!`);
      renderApp();
    },

    // Submit New Customer Requirement
    submitCreateRequirement(event) {
      event.preventDefault();
      const form = event.target;
      const customerId = form.customerId.value;
      const customer = db.customers.find((c) => c.id === customerId) || db.customers[0];
      const productId = form.productId.value;
      const qty = Math.max(1, Number(form.qty.value) || 5);
      const prod = db.products.find((p) => p.id === productId) || db.products[0];

      const newReq = {
        id: `REQ-2026-00${db.requirements.length + 1}`,
        customerId: customer.id,
        customerName: customer.name,
        title: form.title.value.trim(),
        requestedItems: form.requestedItems.value.trim() || `${prod.name} จำนวน ${qty} ${prod.packUnit}`,
        recommendedProductId: prod.id,
        recommendedQty: qty,
        budgetEstimate: Number(form.budgetEstimate.value) || qty * prod.pricePerPack,
        deliveryMode: form.deliveryMode.value,
        status: 'pending',
        linkedDocId: null,
        createdAt: '2026-11-15',
        assignedSales: getCurrentRole().userName,
      };

      db.requirements.unshift(newReq);
      saveState();
      uiState.activeModal = null;
      showToast(`บันทึกความต้องการลูกค้า ${newReq.id} เรียบร้อยแล้ว`);
      renderApp();
    },

    // Submit New Customer
    submitCreateCustomer(event) {
      event.preventDefault();
      const form = event.target;
      const newCus = {
        id: `CUS-00${db.customers.length + 1}`,
        name: form.name.value.trim(),
        type: form.type.value,
        contactPerson: form.contactPerson.value.trim(),
        phone: form.phone.value.trim(),
        taxId: form.taxId.value.trim(),
        address: form.address.value.trim(),
        creditTerm: form.creditTerm.value,
      };
      db.customers.push(newCus);
      saveState();
      uiState.activeModal = null;
      showToast(`เพิ่มข้อมูลลูกค้า "${newCus.name}" (${newCus.id}) สำเร็จ`);
      renderApp();
    },

    // Quick Restock (+5 Packs) or Edit Min Alert
    adjustProductStock(productId, deltaPacks) {
      const prod = db.products.find((p) => p.id === productId);
      if (!prod) return;
      const nextVal = Math.max(0, Number(prod.stockPacks) + Number(deltaPacks));
      prod.stockPacks = nextVal;
      saveState();
      showToast(
        `อัปเดตสต็อก ${prod.id} (${prod.name}): คงเหลือ ${prod.stockPacks} ${prod.packUnit}`
      );
      renderApp();
    },

    updateMinAlert(productId, newMinVal) {
      const prod = db.products.find((p) => p.id === productId);
      if (!prod) return;
      prod.minAlertPacks = Math.max(0, Number(newMinVal) || 0);
      saveState();
      showToast(`ตั้งค่าจุดแจ้งเตือนสต็อกต่ำของ ${prod.id} เป็น ${prod.minAlertPacks} แพ็ก`);
      renderApp();
    },

    // Submit New Product (Pack SKU)
    submitCreateProduct(event) {
      event.preventDefault();
      const form = event.target;
      const newProd = {
        id: form.sku.value.trim().toUpperCase(),
        name: form.name.value.trim(),
        category: form.category.value,
        packUnit: form.packUnit.value.trim(),
        costPerPack: Number(form.costPerPack.value) || 100,
        pricePerPack: Number(form.pricePerPack.value) || 150,
        stockPacks: Number(form.stockPacks.value) || 10,
        minAlertPacks: Number(form.minAlertPacks.value) || 5,
        location: form.location.value.trim() || 'โซน A-05',
      };
      db.products.unshift(newProd);
      saveState();
      uiState.activeModal = null;
      showToast(`เพิ่มสินค้าใหม่ ${newProd.id} (หน่วยตัดสต็อก: ${newProd.packUnit}) สำเร็จ`);
      renderApp();
    },

    // Submit Product Return / Damaged Item
    submitCreateReturn(event) {
      event.preventDefault();
      const form = event.target;
      const productId = form.productId.value;
      const qtyPacks = Math.max(1, Number(form.qtyPacks.value) || 1);
      const actionType = form.actionType.value; // restock | damaged
      const prod = db.products.find((p) => p.id === productId) || db.products[0];

      if (actionType === 'restock') {
        prod.stockPacks = Number(prod.stockPacks) + qtyPacks;
      }

      const newRet = {
        id: `RET-2026-00${db.returns.length + 1}`,
        date: '2026-11-15',
        refDocId: form.refDocId.value,
        productId: prod.id,
        productName: prod.name,
        packUnit: prod.packUnit,
        qtyPacks,
        reason: form.reason.value.trim(),
        actionType,
        costImpact: actionType === 'damaged' ? qtyPacks * prod.costPerPack : 0,
        recordedBy: getCurrentRole().userName,
      };

      db.returns.unshift(newRet);
      saveState();
      uiState.activeModal = null;
      showToast(
        actionType === 'restock'
          ? `รับสินค้าตีกลับเข้าสต็อกปกติ +${qtyPacks} ${prod.packUnit} เรียบร้อยแล้ว`
          : `บันทึกสินค้าชำรุดเสียหาย (หักต้นทุนความเสียหาย ฿${formatCurrency(newRet.costImpact)})`
      );
      renderApp();
    },

    // Database Backup & Reset Demo
    exportBackupJSON() {
      const dataStr =
        'data:text/json;charset=utf-8,' +
        encodeURIComponent(JSON.stringify(db, null, 2));
      const dlAnchor = document.createElement('a');
      dlAnchor.setAttribute('href', dataStr);
      dlAnchor.setAttribute('download', `banchaklang-backup-2026-11-15.json`);
      document.body.appendChild(dlAnchor);
      dlAnchor.click();
      dlAnchor.remove();
      uiState.lastBackupTime = '2026-11-15 (สำรองข้อมูลล่าสุดเมื่อสักครู่)';
      showToast('ดาวน์โหลดไฟล์สำรองฐานข้อมูล (Database Backup .json) สำเร็จ!');
      renderApp();
    },

    resetDemoDatabase() {
      localStorage.removeItem(STORAGE_KEY);
      db = JSON.parse(JSON.stringify(window.BANCHAKLANG_DEFAULT_DATA));
      saveState();
      showToast('รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้นของระบบบัญชาคลังเรียบร้อยแล้ว');
      renderApp();
    },
  };

  // ================= VIEW RENDERERS =================

  function renderTopNavbar() {
    const role = getCurrentRole();
    const kpis = computeKPIs();

    return `
      <header class="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 no-print">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <!-- Brand Identity -->
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 font-bold text-lg">
              บค
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h1 class="text-base sm:text-lg font-bold tracking-tight">บัญชาคลัง (BanchaKlang)</h1>
                <span class="hidden md:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  Stationery Inventory & Document System
                </span>
              </div>
              <p class="text-[11px] text-slate-400">
                ผู้จัดการโครงการ (PM): ${db.projectInfo.projectManager} • โหมดตัดสต็อกเป็นแพ็กตามรหัสสินค้า
              </p>
            </div>
          </div>

          <!-- Role Switcher & Quick Controls -->
          <div class="flex flex-wrap items-center gap-2 sm:gap-3">
            ${
              kpis.lowStockItems.length > 0
                ? `<button onclick="appActions.switchTab('inventory')" class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-medium hover:bg-amber-500/30 transition">
                    <span class="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
                    <span>สต็อกต่ำกว่าเกณฑ์ ${kpis.lowStockItems.length} รายการ</span>
                  </button>`
                : ''
            }

            <!-- Role Switcher Dropdown -->
            <div class="flex items-center bg-slate-800/90 border border-slate-700 rounded-xl p-1 gap-1">
              ${db.roles
                .map(
                  (r) => `
                  <button
                    onclick="appActions.switchRole('${r.id}')"
                    class="px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      uiState.currentRoleId === r.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                    }"
                  >
                    ${r.id === 'executive' ? 'ผู้บริหาร' : r.id === 'sales' ? 'ฝ่ายขาย' : 'ฝ่ายคลัง'}
                  </button>
                `
                )
                .join('')}
            </div>

            <button
              onclick="appActions.openModal('login')"
              class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"
              title="ดูข้อมูลบัญชีที่ Login และจำลองการเปลี่ยนสิทธิ์"
            >
              <span class="h-2 w-2 rounded-full bg-emerald-400"></span>
              <span class="hidden sm:inline">${role.userName}</span>
              <span class="text-slate-400">(สลับบัญชี)</span>
            </button>
          </div>
        </div>

        <!-- Secondary Navigation Bar -->
        <div class="bg-slate-950/60 border-t border-slate-800/80">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between overflow-x-auto">
            <nav class="flex items-center space-x-1 py-1.5">
              ${[
                { id: 'dashboard', label: '1. Dashboard ภาพรวม', badge: null },
                { id: 'crm', label: '2. ลูกค้า & ความต้องการ (CRM)', badge: db.requirements.filter((r) => r.status === 'pending').length || null },
                { id: 'documents', label: '3. เอกสารธุรกิจ (QT/DO/INV/REC)', badge: db.documents.length },
                { id: 'inventory', label: '4. คลังสินค้าแพ็ก & ตีกลับ', badge: kpis.lowStockItems.length ? `!${kpis.lowStockItems.length}` : null },
                { id: 'reports', label: '5. รายงานกำไร-ขาดทุน (P&L)', badge: null },
                { id: 'system', label: '6. สิทธิ์ผู้ใช้ / แผนโครงการ / คู่มือ', badge: null },
              ]
                .map((tab) => {
                  const isAllowed = !uiState.enforceRoleFilter || role.allowedTabs.includes(tab.id);
                  const isActive = uiState.activeTab === tab.id;
                  return `
                    <button
                      onclick="appActions.switchTab('${tab.id}')"
                      class="px-3 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap flex items-center gap-2 transition ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : isAllowed
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          : 'text-slate-600 cursor-not-allowed'
                      }"
                    >
                      <span>${tab.label}</span>
                      ${
                        tab.badge
                          ? `<span class="px-1.5 py-0.5 text-[10px] rounded-full font-bold ${
                              String(tab.badge).startsWith('!')
                                ? 'bg-amber-500 text-slate-950'
                                : isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }">${String(tab.badge).replace('!', '')}</span>`
                          : ''
                      }
                    </button>
                  `;
                })
                .join('')}
            </nav>

            <div class="hidden lg:flex items-center gap-2 py-1.5">
              <label class="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  ${uiState.enforceRoleFilter ? 'checked' : ''}
                  onchange="appActions.toggleEnforceRole()"
                  class="rounded border-slate-600 text-indigo-600 focus:ring-indigo-500"
                />
                <span>จำกัดเมนูตามสิทธิ์ (${role.id.toUpperCase()})</span>
              </label>
            </div>
          </div>
        </div>
      </header>
    `;
  }

  // TAB 1: DASHBOARD
  function renderDashboardTab() {
    const kpis = computeKPIs();
    const role = getCurrentRole();

    const qtCount = db.documents.filter((d) => d.type === 'QT' && d.status !== 'cancelled').length;
    const doCount = db.documents.filter((d) => d.type === 'DO' && d.status !== 'cancelled').length;
    const invCount = db.documents.filter((d) => d.type === 'INV' && d.status !== 'cancelled').length;
    const recCount = db.documents.filter((d) => d.type === 'REC' && d.status !== 'cancelled').length;

    return `
      <div class="space-y-6 tab-transition">
        <!-- Role Banner & Quick Action Bar -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-1 rounded-full text-xs font-semibold border ${role.badgeClass}">
                สิทธิ์ปัจจุบัน: ${role.name}
              </span>
              <span class="text-xs text-slate-500">ผู้ใช้งาน: <strong>${role.userName}</strong></span>
            </div>
            <p class="text-xs sm:text-sm text-slate-600">${role.description}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              onclick="appActions.openModal('createReq')"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
            >
              + บันทึกความต้องการลูกค้า
            </button>
            <button
              onclick="appActions.openModal('createDoc')"
              class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition"
            >
              + ออกเอกสารธุรกิจ (QT/DO/INV/REC)
            </button>
            <button
              onclick="appActions.openModal('createReturn')"
              class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm transition"
            >
              + บันทึกสินค้าตีกลับ/เสียหาย
            </button>
          </div>
        </div>

        <!-- 4 Real-Time KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase">ยอดขายสุทธิ (ไม่รวม VAT)</span>
              <span class="px-2 py-0.5 text-[11px] rounded-full bg-indigo-50 text-indigo-700 font-semibold">เรียลไทม์</span>
            </div>
            <div class="mt-2 text-2xl font-bold text-slate-900">฿${formatCurrency(kpis.totalRevenueExVat)}</div>
            <div class="mt-1 text-xs text-slate-500">
              รวมภาษีขาย VAT 7%: <strong class="text-slate-700">฿${formatCurrency(kpis.totalRevenueIncVat)}</strong>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase">กำไรสุทธิ (หักต้นทุน & เสียหาย)</span>
              <span class="px-2 py-0.5 text-[11px] rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                Margin ${kpis.totalRevenueExVat ? Math.round((kpis.netProfit / kpis.totalRevenueExVat) * 100) : 0}%
              </span>
            </div>
            <div class="mt-2 text-2xl font-bold text-emerald-600">฿${formatCurrency(kpis.netProfit)}</div>
            <div class="mt-1 text-xs text-slate-500">
              ต้นทุนแพ็ก: ฿${formatCurrency(kpis.totalCOGS)} | เสียหาย: <span class="text-rose-600">฿${formatCurrency(kpis.damagedLoss)}</span>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase">สต็อกคงเหลือรวม (แบบแพ็ก)</span>
              <span class="px-2 py-0.5 text-[11px] rounded-full bg-blue-50 text-blue-700 font-semibold">${db.products.length} รหัสสินค้า</span>
            </div>
            <div class="mt-2 text-2xl font-bold text-slate-900">${formatCurrency(kpis.totalStockPacks)} <span class="text-sm font-medium text-slate-500">แพ็ก/ลัง</span></div>
            <div class="mt-1 text-xs text-slate-500">
              มูลค่าทุนคงคลัง: <strong class="text-slate-700">฿${formatCurrency(kpis.totalInventoryCostValue)}</strong>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border ${
            kpis.lowStockItems.length > 0 ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200/80'
          } shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase">แจ้งเตือนสต็อกต่ำกว่าเกณฑ์</span>
              <span class="px-2 py-0.5 text-[11px] rounded-full ${
                kpis.lowStockItems.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              } font-semibold">
                ${kpis.lowStockItems.length > 0 ? 'ต้องสั่งเติม' : 'ปกติ'}
              </span>
            </div>
            <div class="mt-2 text-2xl font-bold ${
              kpis.lowStockItems.length > 0 ? 'text-amber-600' : 'text-emerald-600'
            }">
              ${kpis.lowStockItems.length} <span class="text-sm font-medium">รายการ</span>
            </div>
            <div class="mt-1 text-xs text-slate-500">
              ${
                kpis.lowStockItems.length > 0
                  ? kpis.lowStockItems.map((p) => p.id).join(', ')
                  : 'สต็อกทุกรายการสูงกว่าเกณฑ์ขั้นต่ำ'
              }
            </div>
          </div>
        </div>

        <!-- Document Workflow Pipeline Tracker (Requirement #9.2) -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="text-sm sm:text-base font-bold text-slate-900">
                สถานะการไหลของเอกสารธุรกิจ (End-to-End Document Workflow)
              </h2>
              <p class="text-xs text-slate-500">
                ติดตามสถานะตั้งแต่รับความต้องการลูกค้า → ใบเสนอราคา → ใบส่งของ (ตัดสต็อกแพ็ก) → ใบแจ้งหนี้ → ใบเสร็จรับเงิน/ใบกำกับภาษี
              </p>
            </div>
            <button
              onclick="appActions.switchTab('documents')"
              class="text-xs font-semibold text-indigo-600 hover:text-indigo-800 self-start sm:self-auto"
            >
              ดูรายการเอกสารทั้งหมด →
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div onclick="appActions.switchTab('crm')" class="cursor-pointer p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition">
              <div class="text-[11px] font-semibold text-slate-500">ขั้นที่ 1: รับความต้องการ</div>
              <div class="text-sm font-bold text-slate-800 mt-0.5">Requirement (CRM)</div>
              <div class="mt-2 flex items-baseline justify-between">
                <span class="text-xl font-bold text-indigo-600">${db.requirements.length}</span>
                <span class="text-[11px] text-slate-500">รอทำใบเสนอราคา ${db.requirements.filter((r) => r.status === 'pending').length}</span>
              </div>
            </div>

            <div onclick="appActions.setDocFilter('QT'); appActions.switchTab('documents')" class="cursor-pointer p-3.5 rounded-xl bg-blue-50/60 hover:bg-blue-50 border border-blue-200 transition">
              <div class="text-[11px] font-semibold text-blue-600">ขั้นที่ 2: เสนอราคา</div>
              <div class="text-sm font-bold text-slate-800 mt-0.5">Quotation (QT)</div>
              <div class="mt-2 flex items-baseline justify-between">
                <span class="text-xl font-bold text-blue-700">${qtCount}</span>
                <span class="text-[11px] text-blue-600">รองรับ VAT 7%</span>
              </div>
            </div>

            <div onclick="appActions.setDocFilter('DO'); appActions.switchTab('documents')" class="cursor-pointer p-3.5 rounded-xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200 transition">
              <div class="text-[11px] font-semibold text-amber-700">ขั้นที่ 3: ส่งมอบ/ตัดสต็อก</div>
              <div class="text-sm font-bold text-slate-800 mt-0.5">Delivery Order (DO)</div>
              <div class="mt-2 flex items-baseline justify-between">
                <span class="text-xl font-bold text-amber-700">${doCount}</span>
                <span class="text-[11px] text-amber-700">รองรับแบ่งส่งงวด</span>
              </div>
            </div>

            <div onclick="appActions.setDocFilter('INV'); appActions.switchTab('documents')" class="cursor-pointer p-3.5 rounded-xl bg-purple-50/60 hover:bg-purple-50 border border-purple-200 transition">
              <div class="text-[11px] font-semibold text-purple-700">ขั้นที่ 4: เรียกเก็บเงิน</div>
              <div class="text-sm font-bold text-slate-800 mt-0.5">Invoice (INV)</div>
              <div class="mt-2 flex items-baseline justify-between">
                <span class="text-xl font-bold text-purple-700">${invCount}</span>
                <span class="text-[11px] text-purple-700">รองรับแบ่งชำระ</span>
              </div>
            </div>

            <div onclick="appActions.setDocFilter('REC'); appActions.switchTab('documents')" class="cursor-pointer p-3.5 rounded-xl bg-emerald-50/60 hover:bg-emerald-50 border border-emerald-200 transition">
              <div class="text-[11px] font-semibold text-emerald-700">ขั้นที่ 5: รับเงิน/ใบกำกับภาษี</div>
              <div class="text-sm font-bold text-slate-800 mt-0.5">Receipt / Tax (REC)</div>
              <div class="mt-2 flex items-baseline justify-between">
                <span class="text-xl font-bold text-emerald-700">${recCount}</span>
                <span class="text-[11px] text-emerald-700">รับรู้รายได้จริง</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Low Stock Alert Table + Recent Documents -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Low Stock Alert Panel -->
          <div class="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-3">
                <div>
                  <h3 class="text-sm font-bold text-slate-900">รายการแจ้งเตือนสต็อกต่ำกว่าเกณฑ์ (Low Stock Alert)</h3>
                  <p class="text-xs text-slate-500">ตรวจสอบและกดเติมสต็อกเป็นแพ็กได้ทันที</p>
                </div>
                <span class="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-100 text-amber-800">
                  ${kpis.lowStockItems.length} รายการ
                </span>
              </div>

              ${
                kpis.lowStockItems.length === 0
                  ? `<div class="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs text-emerald-800">
                      สต็อกสินค้าทุกหมวดหมู่มีจำนวนแพ็กเพียงพอตามเกณฑ์ที่ตั้งไว้
                    </div>`
                  : `<div class="space-y-2.5">
                      ${kpis.lowStockItems
                        .map(
                          (item) => `
                        <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
                          <div>
                            <div class="flex items-center gap-1.5">
                              <span class="text-xs font-bold text-slate-900">${item.id}</span>
                              <span class="text-xs text-slate-700 font-medium">${item.name}</span>
                            </div>
                            <div class="text-[11px] text-amber-800 mt-0.5">
                              คงเหลือ <strong>${item.stockPacks}</strong> ${item.packUnit} (จุดแจ้งเตือนขั้นต่ำ: ${item.minAlertPacks})
                            </div>
                          </div>
                          <button
                            onclick="appActions.adjustProductStock('${item.id}', 10)"
                            class="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold shrink-0"
                          >
                            + เติม 10 แพ็ก
                          </button>
                        </div>
                      `
                        )
                        .join('')}
                    </div>`
              }
            </div>

            <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>นโยบายคลัง: ตัดสต็อกเป็นแพ็กตามรหัสสินค้าเท่านั้น</span>
              <button onclick="appActions.switchTab('inventory')" class="text-indigo-600 font-semibold hover:underline">
                จัดการคลังสินค้า →
              </button>
            </div>
          </div>

          <!-- Recent Documents Table -->
          <div class="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div class="flex items-center justify-between mb-3">
              <div>
                <h3 class="text-sm font-bold text-slate-900">เอกสารธุรกิจล่าสุด (Recent Documents)</h3>
                <p class="text-xs text-slate-500">คลิก "ดู/พิมพ์ A4" เพื่อเปิดตัวอย่างเอกสาร หรือกดส่งต่อสถานะ</p>
              </div>
              <button
                onclick="appActions.openModal('createDoc')"
                class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
              >
                + สร้างเอกสารใหม่
              </button>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-slate-200 text-slate-500">
                    <th class="py-2 pr-2">เลขที่เอกสาร</th>
                    <th class="py-2 px-2">ลูกค้า</th>
                    <th class="py-2 px-2">เงื่อนไขแบ่งส่ง/ชำระ</th>
                    <th class="py-2 px-2 text-right">ยอดสุทธิ (รวม VAT)</th>
                    <th class="py-2 pl-2 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${db.documents
                    .slice(0, 5)
                    .map((doc) => {
                      const fin = calcDocTotals(doc);
                      return `
                        <tr class="hover:bg-slate-50/80">
                          <td class="py-2.5 pr-2 font-semibold text-slate-900">
                            <div>${doc.id}</div>
                            <div class="text-[10px] font-normal text-slate-500">${doc.statusLabel}</div>
                          </td>
                          <td class="py-2.5 px-2 text-slate-700">${doc.customerName}</td>
                          <td class="py-2.5 px-2 text-slate-600">${doc.splitMode}</td>
                          <td class="py-2.5 px-2 text-right font-bold text-slate-900">฿${formatCurrency(fin.grandTotal)}</td>
                          <td class="py-2.5 pl-2 text-right">
                            <button
                              onclick="appActions.openDocPreview('${doc.id}')"
                              class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 font-semibold transition"
                            >
                              ดู/พิมพ์ A4
                            </button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 2: CRM & REQUIREMENT TRACKING
  function renderCRMTab() {
    return `
      <div class="space-y-6 tab-transition">
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">
              ระบบจัดการลูกค้าและติดตามความต้องการ (Customer & Requirement Tracking)
            </h2>
            <p class="text-xs text-slate-500">
              รับความต้องการลูกค้า (Requirement) แล้วแปลงเป็นใบเสนอราคา (Quotation) ได้ในคลิกเดียว ลดความซ้ำซ้อนของการทำงาน
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              onclick="appActions.openModal('createCustomer')"
              class="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              + เพิ่มลูกค้าใหม่
            </button>
            <button
              onclick="appActions.openModal('createReq')"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
            >
              + บันทึกความต้องการลูกค้า (Requirement)
            </button>
          </div>
        </div>

        <!-- Requirement Cards -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <h3 class="text-sm font-bold text-slate-900 mb-3">
            รายการความต้องการของลูกค้า (Requirement Pipeline) — ${db.requirements.length} รายการ
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            ${db.requirements
              .map(
                (req) => `
              <div class="rounded-2xl border ${
                req.status === 'pending'
                  ? 'border-amber-200 bg-amber-50/30'
                  : 'border-slate-200 bg-slate-50/50'
              } p-4 flex flex-col justify-between">
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-indigo-700">${req.id}</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      req.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : req.status === 'quoted'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }">
                      ${
                        req.status === 'pending'
                          ? 'รอทำใบเสนอราคา'
                          : req.status === 'quoted'
                          ? `ออกใบเสนอราคาแล้ว (${req.linkedDocId || 'QT'})`
                          : 'ปิดการขายสมบูรณ์'
                      }
                    </span>
                  </div>
                  <h4 class="text-sm font-bold text-slate-900 mt-2">${req.title}</h4>
                  <p class="text-xs font-medium text-slate-700 mt-1">ลูกค้า: ${req.customerName}</p>
                  <div class="mt-2 p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600 space-y-1">
                    <div><strong>สินค้าที่ต้องการ:</strong> ${req.requestedItems}</div>
                    <div><strong>รูปแบบการส่ง/ชำระ:</strong> ${req.deliveryMode}</div>
                    <div><strong>งบประมาณประเมิน:</strong> <span class="font-bold text-slate-900">฿${formatCurrency(req.budgetEstimate)}</span></div>
                  </div>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  <span class="text-[11px] text-slate-500">วันที่บันทึก: ${req.createdAt}</span>
                  ${
                    req.status === 'pending'
                      ? `<button
                          onclick="appActions.convertRequirementToQT('${req.id}')"
                          class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
                        >
                          สร้างใบเสนอราคา (QT) →
                        </button>`
                      : `<button
                          onclick="appActions.switchTab('documents')"
                          class="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold"
                        >
                          ดูเอกสารที่เชื่อมโยง
                        </button>`
                  }
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Customer Directory Table -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <h3 class="text-sm font-bold text-slate-900 mb-3">
            ฐานข้อมูลลูกค้า (Customer Directory) — ${db.customers.length} ราย
          </h3>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="py-2.5 pr-3">รหัสลูกค้า</th>
                  <th class="py-2.5 px-3">ชื่อหน่วยงาน / ร้านค้า</th>
                  <th class="py-2.5 px-3">ประเภท</th>
                  <th class="py-2.5 px-3">ผู้ติดต่อ & โทรศัพท์</th>
                  <th class="py-2.5 px-3">เลขประจำตัวผู้เสียภาษี</th>
                  <th class="py-2.5 pl-3">เงื่อนไขเครดิต</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${db.customers
                  .map(
                    (c) => `
                  <tr class="hover:bg-slate-50">
                    <td class="py-3 pr-3 font-bold text-indigo-700">${c.id}</td>
                    <td class="py-3 px-3 font-semibold text-slate-900">
                      <div>${c.name}</div>
                      <div class="text-[11px] font-normal text-slate-500">${c.address}</div>
                    </td>
                    <td class="py-3 px-3">
                      <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">${c.type}</span>
                    </td>
                    <td class="py-3 px-3 text-slate-700">${c.contactPerson} (${c.phone})</td>
                    <td class="py-3 px-3 font-mono text-slate-600">${c.taxId}</td>
                    <td class="py-3 pl-3 font-semibold text-emerald-700">${c.creditTerm}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 3: BUSINESS DOCUMENTS (QT / DO / INV / REC)
  function renderDocumentsTab() {
    const filteredDocs = db.documents.filter((doc) => {
      const matchType = uiState.docTypeFilter === 'ALL' || doc.type === uiState.docTypeFilter;
      const q = uiState.docSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        doc.id.toLowerCase().includes(q) ||
        doc.customerName.toLowerCase().includes(q) ||
        doc.splitMode.toLowerCase().includes(q);
      return matchType && matchSearch;
    });

    return `
      <div class="space-y-6 tab-transition">
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">
              ระบบออกเอกสารธุรกิจครบวงจร (Quotation / Delivery Order / Invoice / Receipt)
            </h2>
            <p class="text-xs text-slate-500">
              รองรับคำนวณ VAT 7%, การแบ่งส่ง/แบ่งชำระ และการคืนสต็อกอัตโนมัติทันทีเมื่อกดยกเลิกเอกสารที่ตัดสต็อกไปแล้ว
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              onclick="appActions.openModal('createDoc')"
              class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
            >
              + สร้างเอกสารใหม่ (QT / DO / INV / REC)
            </button>
          </div>
        </div>

        <!-- Filter & Search Bar -->
        <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            ${[
              { id: 'ALL', label: 'ทั้งหมด' },
              { id: 'QT', label: 'ใบเสนอราคา (QT)' },
              { id: 'DO', label: 'ใบส่งของ (DO)' },
              { id: 'INV', label: 'ใบแจ้งหนี้ (INV)' },
              { id: 'REC', label: 'ใบเสร็จ/ใบกำกับภาษี (REC)' },
            ]
              .map(
                (tab) => `
              <button
                onclick="appActions.setDocFilter('${tab.id}')"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  uiState.docTypeFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }"
              >
                ${tab.label}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="ค้นหาเลขที่เอกสาร หรือ ชื่อลูกค้า..."
              value="${uiState.docSearchQuery}"
              oninput="appActions.setDocSearch(this.value)"
              class="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        <!-- Documents Table -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="border-b border-slate-200 text-slate-500">
                <th class="py-2.5 pr-3">เลขที่เอกสาร / ประเภท</th>
                <th class="py-2.5 px-3">ลูกค้า & อ้างอิง</th>
                <th class="py-2.5 px-3">รายการสินค้า (แพ็ก)</th>
                <th class="py-2.5 px-3">เงื่อนไขแบ่งส่ง/ชำระ</th>
                <th class="py-2.5 px-3 text-right">ยอดรวม (รวม VAT)</th>
                <th class="py-2.5 px-3">สถานะเอกสาร & สต็อก</th>
                <th class="py-2.5 pl-3 text-right">การดำเนินการ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${filteredDocs
                .map((doc) => {
                  const fin = calcDocTotals(doc);
                  const nextButtonLabel =
                    doc.type === 'QT'
                      ? 'เปิดใบส่งของ (DO) →'
                      : doc.type === 'DO'
                      ? 'เปิดใบแจ้งหนี้ (INV) →'
                      : doc.type === 'INV'
                      ? 'ออกใบเสร็จรับเงิน (REC) →'
                      : null;

                  const typeBadge =
                    doc.type === 'QT'
                      ? 'bg-blue-100 text-blue-800'
                      : doc.type === 'DO'
                      ? 'bg-amber-100 text-amber-800'
                      : doc.type === 'INV'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-emerald-100 text-emerald-800';

                  return `
                    <tr class="${doc.status === 'cancelled' ? 'bg-rose-50/40 opacity-75' : 'hover:bg-slate-50'}">
                      <td class="py-3.5 pr-3">
                        <div class="flex items-center gap-2">
                          <span class="px-2 py-0.5 rounded-md font-bold text-[10px] ${typeBadge}">${doc.type}</span>
                          <span class="font-bold text-slate-900">${doc.id}</span>
                        </div>
                        <div class="text-[11px] text-slate-500 mt-0.5">${doc.typeName} • ${doc.date}</div>
                      </td>
                      <td class="py-3.5 px-3">
                        <div class="font-semibold text-slate-900">${doc.customerName}</div>
                        <div class="text-[11px] text-slate-500">อ้างอิง: ${doc.refDocId || '-'} | โดย: ${doc.createdBy}</div>
                      </td>
                      <td class="py-3.5 px-3 text-slate-700">
                        ${doc.items
                          .map((i) => `<div>• ${i.name} (<strong>${i.qty}</strong> ${i.packUnit})</div>`)
                          .join('')}
                      </td>
                      <td class="py-3.5 px-3">
                        <div class="font-medium text-slate-700">${doc.splitMode}</div>
                        <div class="text-[11px] text-slate-500">${doc.includeVat ? 'รวม VAT 7% แล้ว' : 'ไม่คิด VAT'}</div>
                      </td>
                      <td class="py-3.5 px-3 text-right">
                        <div class="font-bold text-slate-900 text-sm">฿${formatCurrency(fin.grandTotal)}</div>
                        <div class="text-[10px] text-slate-500">ก่อน VAT: ฿${formatCurrency(fin.subTotal)}</div>
                      </td>
                      <td class="py-3.5 px-3">
                        <span class="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          doc.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : doc.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-indigo-50 text-indigo-800'
                        }">
                          ${doc.statusLabel}
                        </span>
                      </td>
                      <td class="py-3.5 pl-3 text-right">
                        <div class="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            onclick="appActions.openDocPreview('${doc.id}')"
                            class="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold"
                          >
                            พิมพ์ A4
                          </button>
                          ${
                            doc.status !== 'cancelled' && nextButtonLabel
                              ? `<button
                                  onclick="appActions.advanceDocumentWorkflow('${doc.id}')"
                                  class="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                                >
                                  ${nextButtonLabel}
                                </button>`
                              : ''
                          }
                          ${
                            doc.status !== 'cancelled'
                              ? `<button
                                  onclick="appActions.cancelDocumentWithAutoRestock('${doc.id}')"
                                  class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 border border-rose-200 font-semibold transition"
                                  title="ยกเลิกเอกสารและคืนสต็อกอัตโนมัติทันที"
                                >
                                  ยกเลิก/คืนสต็อก
                                </button>`
                              : ''
                          }
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // TAB 4: INVENTORY (PACK-BASED) & RETURNS
  function renderInventoryTab() {
    const categories = ['ALL', ...new Set(db.products.map((p) => p.category))];
    const filteredProducts = db.products.filter((p) => {
      const matchCat = uiState.invCategoryFilter === 'ALL' || p.category === uiState.invCategoryFilter;
      const q = uiState.invSearchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.packUnit.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    return `
      <div class="space-y-6 tab-transition">
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-base font-bold text-slate-900">
                ระบบจัดการสต็อกเครื่องเขียนแบบแพ็ก, ต้นทุน และสินค้าตีกลับ/เสียหาย
              </h2>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                ไม่ตัดแยกรายชิ้น (Pack-Only SKU)
              </span>
            </div>
            <p class="text-xs text-slate-500 mt-0.5">
              ตามขอบเขตโครงการ (Section 5 Out-of-Scope): ตัดสต็อกเป็นแพ็ก/กล่อง/ลังตามรหัสสินค้า พร้อมตั้งค่าจุดแจ้งเตือนและบันทึกสินค้าตีกลับ
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              onclick="appActions.openModal('createReturn')"
              class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm"
            >
              + บันทึกสินค้าตีกลับ / ชำรุดเสียหาย
            </button>
            <button
              onclick="appActions.openModal('createProduct')"
              class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
            >
              + เพิ่มรหัสสินค้าใหม่ (แบบแพ็ก)
            </button>
          </div>
        </div>

        <!-- Category & Search Filter -->
        <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            ${categories
              .map(
                (cat) => `
              <button
                onclick="appActions.setInvCategory('${cat}')"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  uiState.invCategoryFilter === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }"
              >
                ${cat === 'ALL' ? 'ทุกหมวดหมู่' : cat}
              </button>
            `
              )
              .join('')}
          </div>
          <div class="w-full sm:w-64">
            <input
              type="text"
              placeholder="ค้นหารหัส SKU หรือชื่อสินค้า..."
              value="${uiState.invSearchQuery}"
              oninput="appActions.setInvSearch(this.value)"
              class="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        <!-- Product Stock Table -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="border-b border-slate-200 text-slate-500">
                <th class="py-2.5 pr-3">รหัสสินค้า (SKU)</th>
                <th class="py-2.5 px-3">ชื่อสินค้า & หมวดหมู่</th>
                <th class="py-2.5 px-3">หน่วยนับแพ็ก</th>
                <th class="py-2.5 px-3 text-right">ต้นทุน/แพ็ก</th>
                <th class="py-2.5 px-3 text-right">ราคาขาย/แพ็ก</th>
                <th class="py-2.5 px-3 text-center">คงเหลือ (แพ็ก)</th>
                <th class="py-2.5 px-3 text-center">จุดเตือนขั้นต่ำ</th>
                <th class="py-2.5 pl-3 text-right">ปรับสต็อกด่วน</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${filteredProducts
                .map((p) => {
                  const isLow = Number(p.stockPacks) <= Number(p.minAlertPacks);
                  const marginPerPack = Number(p.pricePerPack) - Number(p.costPerPack);
                  return `
                    <tr class="${isLow ? 'bg-amber-50/50' : 'hover:bg-slate-50'}">
                      <td class="py-3 pr-3 font-bold text-indigo-700">
                        <div>${p.id}</div>
                        <div class="text-[10px] font-normal text-slate-400">${p.location}</div>
                      </td>
                      <td class="py-3 px-3">
                        <div class="font-semibold text-slate-900">${p.name}</div>
                        <div class="text-[11px] text-slate-500">${p.category}</div>
                      </td>
                      <td class="py-3 px-3">
                        <span class="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold">${p.packUnit}</span>
                      </td>
                      <td class="py-3 px-3 text-right text-slate-600">฿${formatCurrency(p.costPerPack)}</td>
                      <td class="py-3 px-3 text-right">
                        <div class="font-bold text-slate-900">฿${formatCurrency(p.pricePerPack)}</div>
                        <div class="text-[10px] text-emerald-600">กำไร +฿${formatCurrency(marginPerPack)}/แพ็ก</div>
                      </td>
                      <td class="py-3 px-3 text-center">
                        <span class="px-2.5 py-1 rounded-full text-xs font-bold ${
                          isLow ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                        }">
                          ${p.stockPacks}
                        </span>
                        ${
                          isLow
                            ? `<div class="text-[10px] font-semibold text-amber-700 mt-0.5">ต่ำกว่าเกณฑ์!</div>`
                            : ''
                        }
                      </td>
                      <td class="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          value="${p.minAlertPacks}"
                          onchange="appActions.updateMinAlert('${p.id}', this.value)"
                          class="w-16 text-center rounded-lg border border-slate-300 py-1 text-xs font-semibold"
                          title="แก้ไขจุดแจ้งเตือนขั้นต่ำ"
                        />
                      </td>
                      <td class="py-3 pl-3 text-right">
                        <div class="inline-flex items-center gap-1">
                          <button
                            onclick="appActions.adjustProductStock('${p.id}', -1)"
                            class="px-2 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold"
                            title="ตัดสต็อก 1 แพ็ก"
                          >
                            -1
                          </button>
                          <button
                            onclick="appActions.adjustProductStock('${p.id}', 5)"
                            class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                            title="รับเข้าสต็อก +5 แพ็ก"
                          >
                            +5 แพ็ก
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>

        <!-- Returns & Damaged Goods Log -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">
                ประวัติการจัดการสินค้าตีกลับและสินค้าเสียหาย (Return & Damaged Goods Log)
              </h3>
              <p class="text-xs text-slate-500">
                แยกประเภทชัดเจนระหว่าง "รับคืนเข้าสต็อกปกติ" และ "ตัดเป็นสินค้าชำรุดเสียหาย (หักต้นทุนในงบกำไร-ขาดทุน)"
              </p>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="py-2 pr-3">รหัสรายการ / วันที่</th>
                  <th class="py-2 px-3">อ้างอิงเอกสาร</th>
                  <th class="py-2 px-3">สินค้า (แพ็ก)</th>
                  <th class="py-2 px-3">สาเหตุการตีกลับ</th>
                  <th class="py-2 px-3">การจัดการสต็อก</th>
                  <th class="py-2 pl-3 text-right">ผลกระทบต้นทุนเสียหาย</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${db.returns
                  .map(
                    (r) => `
                  <tr class="hover:bg-slate-50">
                    <td class="py-2.5 pr-3 font-semibold text-slate-900">${r.id} (${r.date})</td>
                    <td class="py-2.5 px-3 font-mono text-indigo-700">${r.refDocId}</td>
                    <td class="py-2.5 px-3 font-medium text-slate-800">${r.productName} (${r.qtyPacks} ${r.packUnit})</td>
                    <td class="py-2.5 px-3 text-slate-600">${r.reason}</td>
                    <td class="py-2.5 px-3">
                      <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        r.actionType === 'restock'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }">
                        ${
                          r.actionType === 'restock'
                            ? 'คืนเข้าสต็อกดี (+สต็อกอัตโนมัติ)'
                            : 'ตัดเป็นสินค้าเสียหาย (หักกำไรสุทธิ)'
                        }
                      </span>
                    </td>
                    <td class="py-2.5 pl-3 text-right font-bold ${
                      r.costImpact > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }">
                      ${r.costImpact > 0 ? `-฿${formatCurrency(r.costImpact)}` : '฿0 (ไม่เสียต้นทุน)'}
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 5: PROFIT & LOSS STATEMENT & ANALYTICS
  function renderReportsTab() {
    const kpis = computeKPIs();
    const allMonths = [
      ...db.monthlyHistoricalPL,
      {
        month: 'พ.ย. 69 (เรียลไทม์)',
        revenue: kpis.totalRevenueExVat,
        cost: kpis.totalCOGS,
        damagedLoss: kpis.damagedLoss,
      },
    ];

    return `
      <div class="space-y-6 tab-transition">
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">
              รายงานเชิงวิเคราะห์และงบกำไร-ขาดทุนสุทธิ (Profit & Loss Statement)
            </h2>
            <p class="text-xs text-slate-500">
              คำนวณอัตโนมัติจากยอดขายในเอกสารจริง หักต้นทุนสินค้าต่อแพ็ก (COGS) และหักมูลค่าสินค้าตีกลับที่เสียหาย
            </p>
          </div>
          <button
            onclick="window.print()"
            class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            พิมพ์รายงานผู้บริหาร
          </button>
        </div>

        <!-- P&L Statement Card -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
            <h3 class="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2.5">
              งบกำไร-ขาดทุนประจำงวดปัจจุบัน (Real-Time P&L)
            </h3>

            <div class="space-y-2.5 text-xs">
              <div class="flex justify-between py-1.5">
                <span class="text-slate-600">1. รายได้จากการขายสินค้า (ไม่รวม VAT 7%)</span>
                <span class="font-bold text-slate-900">฿${formatCurrency(kpis.totalRevenueExVat)}</span>
              </div>
              <div class="flex justify-between py-1.5 text-slate-500">
                <span>• ภาษีขาย (VAT 7% ที่เรียกเก็บแทนกรมสรรพากร)</span>
                <span>฿${formatCurrency(kpis.totalVatCollected)}</span>
              </div>
              <div class="flex justify-between py-1.5 border-t border-slate-100">
                <span class="text-slate-600">2. หัก: ต้นทุนขายตามแพ็ก (Cost of Goods Sold)</span>
                <span class="font-semibold text-rose-600">-฿${formatCurrency(kpis.totalCOGS)}</span>
              </div>
              <div class="flex justify-between py-2 px-3 rounded-xl bg-slate-100 font-bold text-slate-900">
                <span>กำไรขั้นต้น (Gross Profit)</span>
                <span>฿${formatCurrency(kpis.grossProfit)}</span>
              </div>
              <div class="flex justify-between py-1.5">
                <span class="text-slate-600">3. หัก: ขาดทุนจากสินค้าตีกลับที่ชำรุด/เสียหาย</span>
                <span class="font-semibold text-rose-600">-฿${formatCurrency(kpis.damagedLoss)}</span>
              </div>
              <div class="flex justify-between py-3 px-4 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-sm">
                <span>กำไรสุทธิ (Net Profit)</span>
                <span>฿${formatCurrency(kpis.netProfit)}</span>
              </div>
            </div>

            <div class="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-[11px] text-indigo-900">
              <strong>หมายเหตุการคำนวณ:</strong> เมื่อมีการออกใบส่งของ (DO) หรือใบเสร็จรับเงิน (REC) ระบบจะรับรู้รายได้และต้นทุนทันที และหากกดยกเลิกเอกสาร ระบบจะคืนสต็อกและปรับปรุงกำไรสุทธิให้อัตโนมัติ
            </div>
          </div>

          <!-- Monthly Trend Comparison Table -->
          <div class="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <h3 class="text-sm font-bold text-slate-900 mb-3">
              เปรียบเทียบผลประกอบการและกำไรสุทธิรายเดือน (6 เดือนล่าสุด)
            </h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-slate-200 text-slate-500">
                    <th class="py-2 pr-2">เดือน</th>
                    <th class="py-2 px-2 text-right">ยอดขาย (ไม่รวม VAT)</th>
                    <th class="py-2 px-2 text-right">ต้นทุนสินค้า (COGS)</th>
                    <th class="py-2 px-2 text-right">สินค้าเสียหาย</th>
                    <th class="py-2 px-2 text-right">กำไรสุทธิ (Net Profit)</th>
                    <th class="py-2 pl-2 text-right">อัตรากำไร</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${allMonths
                    .map((m, idx) => {
                      const net = m.revenue - m.cost - m.damagedLoss;
                      const pct = m.revenue > 0 ? ((net / m.revenue) * 100).toFixed(1) : '0.0';
                      const isCurrent = idx === allMonths.length - 1;
                      return `
                        <tr class="${isCurrent ? 'bg-indigo-50/60 font-semibold' : 'hover:bg-slate-50'}">
                          <td class="py-2.5 pr-2 text-slate-900">${m.month}</td>
                          <td class="py-2.5 px-2 text-right text-slate-800">฿${formatCurrency(m.revenue)}</td>
                          <td class="py-2.5 px-2 text-right text-slate-600">฿${formatCurrency(m.cost)}</td>
                          <td class="py-2.5 px-2 text-right text-rose-600">฿${formatCurrency(m.damagedLoss)}</td>
                          <td class="py-2.5 px-2 text-right font-bold text-emerald-700">฿${formatCurrency(net)}</td>
                          <td class="py-2.5 pl-2 text-right">
                            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                              ${pct}%
                            </span>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 6: SYSTEM PERMISSIONS, 6-WEEK MILESTONES, BACKUP & USER MANUAL
  function renderSystemTab() {
    return `
      <div class="space-y-6 tab-transition">
        <!-- Project Identification & Backup Control -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">
              ข้อมูลโครงการ, สิทธิ์ผู้ใช้งาน 3 บทบาท, การสำรองข้อมูลรายวัน และคู่มือการใช้งาน (User Manual)
            </h2>
            <p class="text-xs text-slate-500">
              ผู้จัดการโครงการ (PM): ${db.projectInfo.projectManager} • สำรองฐานข้อมูลล่าสุด: ${uiState.lastBackupTime}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              onclick="appActions.exportBackupJSON()"
              class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
            >
              สำรองฐานข้อมูลเดี๋ยวนี้ (Daily Backup .JSON)
            </button>
            <button
              onclick="appActions.resetDemoDatabase()"
              class="px-3.5 py-2 rounded-xl border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold"
            >
              รีเซ็ตข้อมูลตัวอย่างเริ่มต้น
            </button>
          </div>
        </div>

        <!-- 3 Stakeholder Roles Matrix -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${db.roles
            .map(
              (r) => `
            <div class="bg-white rounded-2xl p-5 border ${
              uiState.currentRoleId === r.id ? 'border-indigo-500 ring-2 ring-indigo-500/15' : 'border-slate-200/80'
            } shadow-sm flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between">
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-bold border ${r.badgeClass}">${r.name}</span>
                  ${
                    uiState.currentRoleId === r.id
                      ? '<span class="text-[11px] font-bold text-indigo-600">● กำลังใช้งาน</span>'
                      : ''
                  }
                </div>
                <div class="mt-2 font-bold text-sm text-slate-900">${r.userName}</div>
                <div class="text-xs text-slate-500">${r.email}</div>
                <ul class="mt-3 space-y-1.5 text-xs text-slate-700">
                  ${r.permissions.map((perm) => `<li>✓ ${perm}</li>`).join('')}
                </ul>
              </div>
              <button
                onclick="appActions.switchRole('${r.id}')"
                class="mt-4 w-full py-2 rounded-xl text-xs font-semibold ${
                  uiState.currentRoleId === r.id
                    ? 'bg-slate-100 text-slate-500'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }"
              >
                ${uiState.currentRoleId === r.id ? 'อยู่ในสิทธิ์นี้แล้ว' : `สลับเป็นสิทธิ์ ${r.name}`}
              </button>
            </div>
          `
            )
            .join('')}
        </div>

        <!-- 6-Week Master Schedule & User Manual -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <h3 class="text-sm font-bold text-slate-900 mb-3">
              แผนการดำเนินงาน 6 สัปดาห์ (Master Schedule & Agile Phases)
            </h3>
            <div class="space-y-3">
              ${db.milestones
                .map(
                  (m) => `
                <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-indigo-700">${m.week}: ${m.title}</span>
                    <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">${m.status}</span>
                  </div>
                  <p class="text-xs text-slate-600 mt-1">${m.detail}</p>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h3 class="text-sm font-bold text-slate-900">
              คู่มือการใช้งานระบบ (User Manual) & เกณฑ์ตรวจรับงาน (UAT Criteria)
            </h3>
            <div class="space-y-2.5 text-xs text-slate-700">
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong>1. การรับความต้องการและออกใบเสนอราคา (ฝ่ายขาย):</strong>
                ไปที่เมนู <em>ลูกค้า & ความต้องการ (CRM)</em> บันทึกสิ่งที่ลูกค้าต้องการ จากนั้นกดปุ่ม <strong>"สร้างใบเสนอราคา (QT)"</strong> ระบบจะดึงข้อมูลมาสร้างเอกสารให้อัตโนมัติ
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong>2. การส่งของและตัดสต็อกแบบแพ็ก (ฝ่ายคลังสินค้า):</strong>
                ในหน้า <em>เอกสารธุรกิจ</em> กดปุ่ม <strong>"เปิดใบส่งของ (DO)"</strong> ระบบจะตัดสต็อกสินค้าตามจำนวนแพ็ก/กล่อง/ลังอัตโนมัติ (ไม่มีการตัดแยกรายชิ้นตามขอบเขตโครงการ)
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong>3. การยกเลิกเอกสารและคืนสต็อกอัตโนมัติ:</strong>
                เมื่อกดปุ่ม <strong>"ยกเลิก/คืนสต็อก"</strong> ในเอกสารที่มีการตัดสต็อกไปแล้ว ระบบจะบวกจำนวนแพ็กกลับเข้าคลังสินค้าทันทีแบบเรียลไทม์
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <strong>4. การตรวจสอบกำไรสุทธิ (เจ้าของร้าน/ผู้บริหาร):</strong>
                ไปที่เมนู <em>รายงานกำไร-ขาดทุน (P&L)</em> ระบบจะคำนวณ <code>รายได้ไม่รวม VAT - ต้นทุนแพ็ก - สินค้าตีกลับที่ชำรุดเสียหาย = กำไรสุทธิ</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Helper for Draft Items inside Create Document Modal
  function renderDraftDocItemsHTML() {
    return uiState.draftDocItems
      .map(
        (row, idx) => `
      <div class="draft-item-row grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
        <div class="col-span-8">
          <select class="draft-prod-select w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
            ${db.products
              .map(
                (p) => `
              <option value="${p.id}" ${p.id === row.productId ? 'selected' : ''}>
                [${p.id}] ${p.name} — ${p.packUnit} (฿${formatCurrency(p.pricePerPack)} | คงเหลือ ${p.stockPacks})
              </option>
            `
              )
              .join('')}
          </select>
        </div>
        <div class="col-span-3">
          <input
            type="number"
            min="1"
            value="${row.qty}"
            class="draft-qty-input w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-center font-semibold"
            placeholder="จำนวนแพ็ก"
          />
        </div>
        <div class="col-span-1 text-right">
          ${
            uiState.draftDocItems.length > 1
              ? `<button type="button" onclick="appActions.removeDraftDocItemRow(${idx})" class="text-rose-600 hover:text-rose-800 font-bold text-sm px-1">×</button>`
              : ''
          }
        </div>
      </div>
    `
      )
      .join('');
  }

  // MODALS & A4 DOCUMENT PREVIEW
  function renderModals() {
    // 1. A4 Print Preview Modal
    if (uiState.previewDocId) {
      const doc = db.documents.find((d) => d.id === uiState.previewDocId);
      if (!doc) return '';
      const customer = db.customers.find((c) => c.id === doc.customerId) || db.customers[0];
      const fin = calcDocTotals(doc);

      return `
        <div class="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div class="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div class="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 no-print">
              <div>
                <h3 class="text-sm font-bold text-slate-900">ตัวอย่างเอกสารธุรกิจ A4 พร้อมพิมพ์ (${doc.id})</h3>
                <p class="text-xs text-slate-500">รองรับการพิมพ์ลงกระดาษ A4 หรือบันทึกเป็น PDF</p>
              </div>
              <div class="flex items-center gap-2">
                <button
                  onclick="appActions.printCurrentDoc()"
                  class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow"
                >
                  พิมพ์เอกสาร / บันทึก PDF
                </button>
                <button
                  onclick="appActions.closeModal()"
                  class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>

            <!-- Printable Area -->
            <div id="a4-print-area" class="p-6 border border-slate-200 rounded-xl bg-white text-xs space-y-5">
              <div class="flex justify-between items-start border-b border-slate-200 pb-4">
                <div>
                  <h2 class="text-lg font-bold text-slate-900">ร้านเครื่องเขียนบัญชาคลัง (BanchaKlang Stationery)</h2>
                  <p class="text-slate-600">99/8 ถนนพระราม 4 แขวงคลองเตย เขตคลองเตย กรุงเทพฯ 10110</p>
                  <p class="text-slate-600">เลขประจำตัวผู้เสียภาษี: 0105569001234 (สำนักงานใหญ่) • โทร: 02-001-9988</p>
                </div>
                <div class="text-right">
                  <div class="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white font-bold text-sm">
                    ${doc.typeName}
                  </div>
                  <div class="mt-1 font-bold text-slate-900">เลขที่เอกสาร: ${doc.id}</div>
                  <div class="text-slate-600">วันที่ออกเอกสาร: ${doc.date}</div>
                  <div class="text-slate-500">เอกสารอ้างอิง: ${doc.refDocId || '-'}</div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <div>
                  <div class="font-bold text-slate-700">ลูกค้า (Customer):</div>
                  <div class="font-bold text-slate-900 text-sm mt-0.5">${customer.name}</div>
                  <div class="text-slate-600">${customer.address}</div>
                  <div class="text-slate-600 mt-0.5">เลขผู้เสียภาษี: ${customer.taxId} • โทร: ${customer.phone}</div>
                </div>
                <div class="text-right space-y-1">
                  <div><span class="text-slate-500">เงื่อนไขการส่ง/ชำระ:</span> <strong class="text-slate-900">${doc.splitMode}</strong></div>
                  <div><span class="text-slate-500">เครดิตเทอม:</span> <strong>${customer.creditTerm}</strong></div>
                  <div><span class="text-slate-500">ผู้ออกเอกสาร:</span> <strong>${doc.createdBy}</strong></div>
                  <div><span class="text-slate-500">สถานะ:</span> <strong class="text-indigo-700">${doc.statusLabel}</strong></div>
                </div>
              </div>

              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-y border-slate-300 bg-slate-100 text-slate-700">
                    <th class="py-2 px-2">#</th>
                    <th class="py-2 px-2">รหัสสินค้า</th>
                    <th class="py-2 px-2">รายการสินค้า (หน่วยแพ็ก)</th>
                    <th class="py-2 px-2 text-center">จำนวนแพ็ก</th>
                    <th class="py-2 px-2 text-right">ราคา/แพ็ก</th>
                    <th class="py-2 px-2 text-right">จำนวนเงิน (บาท)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  ${doc.items
                    .map(
                      (item, i) => `
                    <tr>
                      <td class="py-2.5 px-2">${i + 1}</td>
                      <td class="py-2.5 px-2 font-mono font-semibold">${item.productId}</td>
                      <td class="py-2.5 px-2 font-medium text-slate-900">${item.name} (${item.packUnit})</td>
                      <td class="py-2.5 px-2 text-center font-bold">${item.qty}</td>
                      <td class="py-2.5 px-2 text-right">${formatCurrency(item.unitPrice)}</td>
                      <td class="py-2.5 px-2 text-right font-semibold">${formatCurrency(item.qty * item.unitPrice)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>

              <div class="flex justify-end pt-3">
                <div class="w-72 space-y-1.5">
                  <div class="flex justify-between text-slate-600">
                    <span>รวมมูลค่าสินค้า (Sub-Total):</span>
                    <span class="font-semibold">฿${formatCurrency(fin.subTotal)}</span>
                  </div>
                  <div class="flex justify-between text-slate-600">
                    <span>ภาษีมูลค่าเพิ่ม (VAT 7%):</span>
                    <span class="font-semibold">฿${formatCurrency(fin.vatAmount)}</span>
                  </div>
                  <div class="flex justify-between py-2 px-3 rounded-lg bg-slate-900 text-white font-bold text-sm">
                    <span>ยอดรวมสุทธิ (Grand Total):</span>
                    <span>฿${formatCurrency(fin.grandTotal)}</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-6 pt-8 border-t border-slate-200 text-center text-slate-600">
                <div>
                  <div class="border-b border-slate-300 h-8"></div>
                  <div class="mt-1 font-semibold">ผู้รับสินค้า / ลูกค้า</div>
                  <div class="text-[10px]">วันที่ ____/____/________</div>
                </div>
                <div>
                  <div class="border-b border-slate-300 h-8"></div>
                  <div class="mt-1 font-semibold">ผู้จัดเตรียม/ส่งของ (ฝ่ายคลัง)</div>
                  <div class="text-[10px]">วันที่ ____/____/________</div>
                </div>
                <div>
                  <div class="border-b border-slate-300 h-8"></div>
                  <div class="mt-1 font-semibold">ผู้อนุมัติ / ผู้มีอำนาจลงนาม</div>
                  <div class="text-[10px]">ร้านเครื่องเขียนบัญชาคลัง</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 2. Create Document Modal
    if (uiState.activeModal === 'createDoc') {
      return `
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onsubmit="appActions.submitCreateDocument(event)"
            class="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8"
          >
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 class="text-base font-bold text-slate-900">สร้างเอกสารธุรกิจใหม่ (QT / DO / INV / REC)</h3>
              <button type="button" onclick="appActions.closeModal()" class="text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label class="font-semibold text-slate-700 block mb-1">ประเภทเอกสาร</label>
                <select name="docType" class="w-full rounded-xl border border-slate-300 px-3 py-2 font-medium">
                  <option value="QT">ใบเสนอราคา (Quotation - QT)</option>
                  <option value="DO">ใบส่งของ (Delivery Order - DO) [ตัดสต็อกแพ็ก]</option>
                  <option value="INV">ใบแจ้งหนี้ (Invoice - INV)</option>
                  <option value="REC">ใบเสร็จรับเงิน/ใบกำกับภาษี (Receipt - REC) [ตัดสต็อกแพ็ก]</option>
                </select>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">เลือกลูกค้า</label>
                <select name="customerId" class="w-full rounded-xl border border-slate-300 px-3 py-2 font-medium">
                  ${db.customers.map((c) => `<option value="${c.id}">${c.name} (${c.creditTerm})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">เงื่อนไขการแบ่งส่ง / แบ่งชำระ</label>
                <select name="splitMode" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                  <option value="ส่งครบครั้งเดียว / ชำระเต็มจำนวน 100%">ส่งครบครั้งเดียว / ชำระเต็มจำนวน 100%</option>
                  <option value="แบ่งส่งงวดที่ 1/2 (50%) / แบ่งชำระตามงวด">แบ่งส่งงวดที่ 1/2 (50%) / แบ่งชำระตามงวด</option>
                  <option value="แบ่งส่งงวดที่ 2/2 (ครบจำนวน)">แบ่งส่งงวดที่ 2/2 (ครบจำนวน)</option>
                  <option value="แบ่งชำระงวดที่ 1 (มัดจำ 50%)">แบ่งชำระงวดที่ 1 (มัดจำ 50%)</option>
                </select>
              </div>
              <div class="flex items-end pb-2">
                <label class="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                  <input type="checkbox" name="includeVat" checked class="rounded text-indigo-600" />
                  <span>คำนวณภาษีมูลค่าเพิ่ม (VAT 7%)</span>
                </label>
              </div>
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-xs font-bold text-slate-800">รายการสินค้าเครื่องเขียน (ระบุจำนวนแพ็ก/กล่อง/ลัง)</label>
                <button
                  type="button"
                  onclick="appActions.addDraftDocItemRow()"
                  class="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                >
                  + เพิ่มรายการสินค้า
                </button>
              </div>
              <div id="draft-doc-items-container" class="space-y-2">
                ${renderDraftDocItemsHTML()}
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onclick="appActions.closeModal()"
                class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                บันทึกและออกเอกสาร
              </button>
            </div>
          </form>
        </div>
      `;
    }

    // 3. Create Requirement Modal
    if (uiState.activeModal === 'createReq') {
      return `
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onsubmit="appActions.submitCreateRequirement(event)"
            class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 class="text-base font-bold text-slate-900">บันทึกความต้องการลูกค้า (Requirement Tracking)</h3>
            <div class="space-y-3 text-xs">
              <div>
                <label class="font-semibold text-slate-700 block mb-1">ลูกค้า</label>
                <select name="customerId" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                  ${db.customers.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">หัวข้อความต้องการสั่งซื้อ</label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="เช่น ขอใบเสนอราคาชุดอุปกรณ์สำนักงานประจำเดือน"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">สินค้าหลักที่ต้องการ</label>
                  <select name="productId" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    ${db.products.map((p) => `<option value="${p.id}">${p.name} (${p.packUnit})</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">จำนวนแพ็กโดยประมาณ</label>
                  <input type="number" name="qty" min="1" value="10" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">รายละเอียดเพิ่มเติม</label>
                <input
                  type="text"
                  name="requestedItems"
                  placeholder="ระบุรายการสินค้าและเงื่อนไขเพิ่มเติม"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">งบประมาณประเมิน (บาท)</label>
                  <input type="number" name="budgetEstimate" value="15000" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">เงื่อนไขการส่งมอบ</label>
                  <select name="deliveryMode" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    <option value="ส่งครบครั้งเดียว">ส่งครบครั้งเดียว</option>
                    <option value="แบ่งส่ง 2 งวด">แบ่งส่ง 2 งวด</option>
                    <option value="แบ่งชำระ 2 งวด">แบ่งชำระ 2 งวด</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button type="button" onclick="appActions.closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
              <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">บันทึกความต้องการ</button>
            </div>
          </form>
        </div>
      `;
    }

    // 4. Create Return / Damaged Goods Modal
    if (uiState.activeModal === 'createReturn') {
      return `
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onsubmit="appActions.submitCreateReturn(event)"
            class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 class="text-base font-bold text-slate-900">บันทึกสินค้าตีกลับ / สินค้าเสียหาย (ฝ่ายคลังสินค้า)</h3>
            <div class="space-y-3 text-xs">
              <div>
                <label class="font-semibold text-slate-700 block mb-1">อ้างอิงเลขที่เอกสารส่งของ/ใบเสร็จ</label>
                <select name="refDocId" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                  ${db.documents.map((d) => `<option value="${d.id}">${d.id} — ${d.customerName}</option>`).join('')}
                </select>
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2">
                  <label class="font-semibold text-slate-700 block mb-1">สินค้าที่รับตีกลับ</label>
                  <select name="productId" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    ${db.products.map((p) => `<option value="${p.id}">${p.name} (${p.packUnit})</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">จำนวน (แพ็ก)</label>
                  <input type="number" name="qtyPacks" min="1" value="1" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">สาเหตุการตีกลับ / ความเสียหาย</label>
                <input
                  type="text"
                  name="reason"
                  required
                  placeholder="เช่น กล่องเปียกชื้นจากการขนส่ง หรือ ลูกค้าสั่งเกินจำนวน"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">การจัดการสต็อกและต้นทุน</label>
                <select name="actionType" class="w-full rounded-xl border border-slate-300 px-3 py-2 font-medium">
                  <option value="restock">สภาพสมบูรณ์ — รับคืนเข้าสต็อกปกติ (+เพิ่มสต็อกอัตโนมัติ)</option>
                  <option value="damaged">สินค้าชำรุดเสียหาย — ตัดเป็นต้นทุนความเสียหายในงบกำไร-ขาดทุน</option>
                </select>
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button type="button" onclick="appActions.closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
              <button type="submit" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold">บันทึกรายการตีกลับ</button>
            </div>
          </form>
        </div>
      `;
    }

    // 5. Add New Product Modal
    if (uiState.activeModal === 'createProduct') {
      return `
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onsubmit="appActions.submitCreateProduct(event)"
            class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 class="text-base font-bold text-slate-900">เพิ่มรหัสสินค้าเครื่องเขียนใหม่ (ตัดสต็อกแบบแพ็ก)</h3>
            <div class="space-y-3 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">รหัสสินค้า (SKU)</label>
                  <input type="text" name="sku" required value="ST-NEW-00${db.products.length + 1}" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">หน่วยแพ็ก (ไม่ตัดรายชิ้น)</label>
                  <input type="text" name="packUnit" required placeholder="เช่น กล่อง (12 ด้าม)" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">ชื่อสินค้าเครื่องเขียน</label>
                <input type="text" name="name" required placeholder="ระบุชื่อสินค้าและรุ่น" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">หมวดหมู่สินค้า</label>
                  <select name="category" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    <option value="อุปกรณ์เขียน (Writing)">อุปกรณ์เขียน (Writing)</option>
                    <option value="กระดาษและสมุด (Paper)">กระดาษและสมุด (Paper)</option>
                    <option value="อุปกรณ์สำนักงาน (Office)">อุปกรณ์สำนักงาน (Office)</option>
                    <option value="อุปกรณ์ศิลปะ (Art)">อุปกรณ์ศิลปะ (Art)</option>
                  </select>
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">โซนจัดเก็บในคลัง</label>
                  <input type="text" name="location" value="โซน A-05" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">ต้นทุนต่อแพ็ก (บาท)</label>
                  <input type="number" name="costPerPack" required value="220" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">ราคาขายต่อแพ็ก (บาท)</label>
                  <input type="number" name="pricePerPack" required value="350" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">จำนวนสต็อกเริ่มต้น (แพ็ก)</label>
                  <input type="number" name="stockPacks" required value="25" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">จุดแจ้งเตือนขั้นต่ำ (แพ็ก)</label>
                  <input type="number" name="minAlertPacks" required value="10" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button type="button" onclick="appActions.closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
              <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">เพิ่มสินค้าเข้าคลัง</button>
            </div>
          </form>
        </div>
      `;
    }

    // 6. Add Customer Modal
    if (uiState.activeModal === 'createCustomer') {
      return `
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onsubmit="appActions.submitCreateCustomer(event)"
            class="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 class="text-base font-bold text-slate-900">เพิ่มข้อมูลลูกค้าใหม่</h3>
            <div class="space-y-3 text-xs">
              <div>
                <label class="font-semibold text-slate-700 block mb-1">ชื่อหน่วยงาน / บริษัท / ร้านค้า</label>
                <input type="text" name="name" required placeholder="เช่น โรงเรียนเตรียมอุดมพัฒนา" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">ประเภทลูกค้า</label>
                  <select name="type" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    <option value="สถานศึกษา">สถานศึกษา</option>
                    <option value="องค์กรเอกชน">องค์กรเอกชน</option>
                    <option value="ร้านค้าปลีก-ส่ง">ร้านค้าปลีก-ส่ง</option>
                  </select>
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">เงื่อนไขเครดิต</label>
                  <select name="creditTerm" class="w-full rounded-xl border border-slate-300 px-3 py-2">
                    <option value="เครดิต 30 วัน">เครดิต 30 วัน</option>
                    <option value="เครดิต 15 วัน">เครดิต 15 วัน</option>
                    <option value="เงินสด / โอนชำระ">เงินสด / โอนชำระ</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">ชื่อผู้ติดต่อ</label>
                  <input type="text" name="contactPerson" required placeholder="ชื่อผู้ติดต่อ" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label class="font-semibold text-slate-700 block mb-1">เบอร์โทรศัพท์</label>
                  <input type="text" name="phone" required placeholder="08x-xxx-xxxx" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">เลขประจำตัวผู้เสียภาษี (13 หลัก)</label>
                <input type="text" name="taxId" required value="0105569005544" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label class="font-semibold text-slate-700 block mb-1">ที่อยู่สำหรับออกใบกำกับภาษี</label>
                <input type="text" name="address" required placeholder="ระบุที่อยู่" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button type="button" onclick="appActions.closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
              <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">บันทึกลูกค้า</button>
            </div>
          </form>
        </div>
      `;
    }

    // 7. Role Login Switcher Modal
    if (uiState.activeModal === 'login') {
      return `
        <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-900">ระบบเข้าสู่ระบบและสลับสิทธิ์ผู้ใช้งาน (RBAC Login)</h3>
                <p class="text-xs text-slate-500">เลือกบทบาทเพื่อทดสอบสิทธิ์การใช้งานตามเอกสาร Project Plan</p>
              </div>
              <button onclick="appActions.closeModal()" class="text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>
            <div class="space-y-2.5">
              ${db.roles
                .map(
                  (r) => `
                <button
                  onclick="appActions.switchRole('${r.id}'); appActions.closeModal();"
                  class="w-full text-left p-3.5 rounded-xl border ${
                    uiState.currentRoleId === r.id
                      ? 'border-indigo-600 bg-indigo-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  } transition"
                >
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-xs text-slate-900">${r.name}</span>
                    <span class="text-[11px] text-indigo-600 font-semibold">${r.userName}</span>
                  </div>
                  <p class="text-[11px] text-slate-500 mt-1">${r.description}</p>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  function renderApp() {
    const root = document.getElementById('app-root');
    if (!root) return;

    let mainContent = '';
    if (uiState.activeTab === 'dashboard') mainContent = renderDashboardTab();
    else if (uiState.activeTab === 'crm') mainContent = renderCRMTab();
    else if (uiState.activeTab === 'documents') mainContent = renderDocumentsTab();
    else if (uiState.activeTab === 'inventory') mainContent = renderInventoryTab();
    else if (uiState.activeTab === 'reports') mainContent = renderReportsTab();
    else if (uiState.activeTab === 'system') mainContent = renderSystemTab();

    root.innerHTML = `
      <div class="min-h-screen flex flex-col">
        ${renderTopNavbar()}
        <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          ${mainContent}
        </main>
        <footer class="bg-white border-t border-slate-200/80 py-4 px-4 sm:px-6 text-center text-xs text-slate-500 no-print">
          ระบบ <strong>บัญชาคลัง (BanchaKlang)</strong> — โครงการพัฒนาระบบจัดการสต็อกและเอกสารธุรกิจเครื่องเขียน • ผู้จัดการโครงการ: ${db.projectInfo.projectManager}
        </footer>
        ${renderModals()}
      </div>
    `;
  }

  // Initialize on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', () => {
    renderApp();
  });
})();
