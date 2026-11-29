const { useState, useMemo, useEffect } = React;

// ข้อมูลบทบาทผู้ใช้งานตามเอกสาร Project Plan (Key Stakeholders & RBAC)
const ROLES = {
  OWNER: {
    id: 'OWNER',
    name: 'เจ้าของร้าน / ผู้บริหาร',
    badge: 'Executive / Owner',
    user: 'คุณถลัชนันท์ (ผู้บริหาร)',
    color: 'bg-indigo-600 text-white',
    softColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    desc: 'อนุมัติโครงการ, ตรวจดูรายงานกำไร-ขาดทุน และดูภาพรวมทั้งหมด',
    allowedTabs: ['dashboard', 'documents', 'inventory', 'customers', 'reports', 'roles']
  },
  SALES: {
    id: 'SALES',
    name: 'พนักงานขาย (Sales)',
    badge: 'Sales Officer',
    user: 'คุณนภัสสร (ฝ่ายขาย)',
    color: 'bg-emerald-600 text-white',
    softColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    desc: 'จัดการลูกค้า, รับความต้องการ, ออกใบเสนอราคา (QT), ใบแจ้งหนี้ (INV), ใบเสร็จรับเงิน (REC)',
    allowedTabs: ['dashboard', 'documents', 'customers', 'inventory', 'roles']
  },
  INVENTORY: {
    id: 'INVENTORY',
    name: 'พนักงานคลังสินค้า (Inventory)',
    badge: 'Warehouse Staff',
    user: 'คุณธนกร (ฝ่ายคลังสินค้า)',
    color: 'bg-amber-600 text-white',
    softColor: 'bg-amber-50 text-amber-800 border-amber-200',
    desc: 'ออกใบส่งของ (DO), ตัดสต็อกเป็นแพ็ก, จัดการสินค้าตีกลับ/เสียหาย, ตั้งค่าแจ้งเตือนสต็อก',
    allowedTabs: ['dashboard', 'inventory', 'documents', 'roles']
  }
};

const DOC_TYPES = {
  QT: { code: 'QT', label: 'ใบเสนอราคา (Quotation)', badge: 'bg-sky-100 text-sky-800 border-sky-200', next: 'DO', nextLabel: 'ออกใบส่งของ (DO) & ตัดสต็อก' },
  DO: { code: 'DO', label: 'ใบส่งของ (Delivery Order)', badge: 'bg-amber-100 text-amber-800 border-amber-200', next: 'INV', nextLabel: 'ออกใบแจ้งหนี้ (INV)' },
  INV: { code: 'INV', label: 'ใบแจ้งหนี้ (Invoice)', badge: 'bg-purple-100 text-purple-800 border-purple-200', next: 'REC', nextLabel: 'ออกใบเสร็จ/ใบกำกับภาษี (REC)' },
  REC: { code: 'REC', label: 'ใบเสร็จรับเงิน/ใบกำกับภาษี', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200', next: null, nextLabel: null }
};

function formatCurrency(num) {
  return new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num || 0);
}

function calcDocTotals(doc) {
  const subTotal = doc.items.reduce((sum, item) => sum + item.qty * item.price, 0);
  const totalCost = doc.items.reduce((sum, item) => sum + item.qty * (item.cost || 0), 0);
  let vat = 0;
  let grandTotal = subTotal;
  if (doc.vatType === 'แยก VAT 7%') {
    vat = subTotal * 0.07;
    grandTotal = subTotal + vat;
  } else if (doc.vatType === 'รวม VAT 7%') {
    vat = subTotal - subTotal / 1.07;
    grandTotal = subTotal;
  }
  const netRevenue = doc.vatType === 'รวม VAT 7%' ? subTotal / 1.07 : subTotal;
  const netProfit = netRevenue - totalCost;
  return { subTotal, vat, grandTotal, totalCost, netRevenue, netProfit };
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [currentRole, setCurrentRole] = useState('OWNER');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [products, setProducts] = useState(window.INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState(window.INITIAL_CUSTOMERS);
  const [requirements, setRequirements] = useState(window.INITIAL_REQUIREMENTS);
  const [documents, setDocuments] = useState(window.INITIAL_DOCUMENTS);
  const [returns, setReturns] = useState(window.INITIAL_RETURNS);
  const [toast, setToast] = useState(null);

  // Modal states
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showCreateDocModal, setShowCreateDocModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showReqModal, setShowReqModal] = useState(false);
  const [docFilter, setDocFilter] = useState('ALL');
  const [searchStock, setSearchStock] = useState('');

  // Form states for new Document
  const [newDocForm, setNewDocForm] = useState({
    type: 'QT',
    customerId: 'CUS-001',
    deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
    paymentMode: 'ชำระเต็มจำนวน (100%)',
    vatType: 'แยก VAT 7%',
    productId: 'PAP-001',
    qty: 5
  });

  // Form states for new Product
  const [newProdForm, setNewProdForm] = useState({
    id: 'PEN-003',
    name: '',
    category: 'อุปกรณ์เขียน (Writing)',
    unit: 'แพ็ก (12 ชิ้น)',
    costPrice: 100,
    sellingPrice: 160,
    stock: 30,
    minStock: 10,
    location: 'โซน A-05'
  });

  // Form states for Return / Damaged Item
  const [newReturnForm, setNewReturnForm] = useState({
    refDoc: 'DO-202611-003',
    productId: 'PAP-001',
    qty: 1,
    reason: 'กล่องชำรุดจากการขนส่ง',
    actionType: 'RESTOCK' // RESTOCK or WRITEOFF
  });

  // Form states for Customer Requirement
  const [newReqForm, setNewReqForm] = useState({
    customerId: 'CUS-001',
    title: '',
    requestedItems: '',
    estimatedBudget: 10000,
    dueDate: '2026-11-25',
    note: ''
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  };

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  });

  const roleInfo = ROLES[currentRole];

  // Computed KPI Metrics
  const metrics = useMemo(() => {
    const activeDocs = documents.filter(d => d.status !== 'ยกเลิกเอกสาร (คืนสต็อกแล้ว)');
    const billedDocs = activeDocs.filter(d => d.type === 'REC' || d.type === 'INV');

    let totalRevenue = 0;
    let totalCOGS = 0;
    billedDocs.forEach(d => {
      const t = calcDocTotals(d);
      totalRevenue += t.netRevenue;
      totalCOGS += t.totalCost;
    });

    const damagedLoss = returns.reduce((sum, r) => sum + (r.lossAmount || 0), 0);
    const grossProfit = totalRevenue - totalCOGS;
    const netProfit = grossProfit - damagedLoss;

    const lowStockItems = products.filter(p => p.stock <= p.minStock);
    const totalInventoryValue = products.reduce((sum, p) => sum + p.stock * p.costPrice, 0);

    return {
      totalRevenue,
      totalCOGS,
      damagedLoss,
      grossProfit,
      netProfit,
      lowStockItems,
      totalInventoryValue,
      activeDocsCount: activeDocs.length
    };
  }, [documents, products, returns]);

  // Role Change Handler
  const handleRoleChange = (newRole) => {
    setCurrentRole(newRole);
    if (!ROLES[newRole].allowedTabs.includes(activeTab)) {
      setActiveTab('dashboard');
    }
    showToast(`สลับสิทธิ์ผู้ใช้งานเป็น: ${ROLES[newRole].name}`, 'info');
  };

  // Convert Document to Next Step in Workflow (QT -> DO -> INV -> REC)
  const handleAdvanceDoc = (doc) => {
    const typeMeta = DOC_TYPES[doc.type];
    if (!typeMeta || !typeMeta.next) return;

    // Check role permissions
    if (typeMeta.next === 'DO' && currentRole === 'SALES') {
      showToast('เฉพาะ "พนักงานคลังสินค้า" หรือ "ผู้บริหาร" ที่สามารถออกใบส่งของ (DO) และตัดสต็อกได้', 'warning');
      return;
    }

    const nextType = typeMeta.next;
    const newDocId = `${nextType}-202611-00${documents.length + 1}`;
    let shouldDeductStock = doc.stockDeducted;

    // Deduct pack stock when moving from QT -> DO
    if (nextType === 'DO' && !doc.stockDeducted) {
      const updatedProducts = products.map(prod => {
        const line = doc.items.find(i => i.productId === prod.id);
        if (line) {
          return { ...prod, stock: Math.max(0, prod.stock - line.qty) };
        }
        return prod;
      });
      setProducts(updatedProducts);
      shouldDeductStock = true;
    }

    const nextStatusMap = {
      DO: 'จัดส่งแล้ว (ตัดสต็อก)',
      INV: 'รอรับชำระเงิน',
      REC: 'ชำระเงินครบถ้วน'
    };

    const updatedDocs = documents.map(d =>
      d.id === doc.id
        ? {
            ...d,
            id: newDocId,
            type: nextType,
            typeName: DOC_TYPES[nextType].label,
            status: nextStatusMap[nextType],
            stockDeducted: shouldDeductStock
          }
        : d
    );

    setDocuments(updatedDocs);
    showToast(`ดำเนินการเปลี่ยนเอกสาร ${doc.id} เป็น ${newDocId} สำเร็จ!`);
  };

  // Cancel Document & Auto-Return Stock (Requirement 9.3 in Project Plan)
  const handleCancelDocument = (doc) => {
    if (doc.status === 'ยกเลิกเอกสาร (คืนสต็อกแล้ว)') return;

    if (doc.stockDeducted) {
      const restoredProducts = products.map(prod => {
        const line = doc.items.find(i => i.productId === prod.id);
        if (line) {
          return { ...prod, stock: prod.stock + line.qty };
        }
        return prod;
      });
      setProducts(restoredProducts);
    }

    const updatedDocs = documents.map(d =>
      d.id === doc.id
        ? { ...d, status: 'ยกเลิกเอกสาร (คืนสต็อกแล้ว)', stockDeducted: false }
        : d
    );
    setDocuments(updatedDocs);
    showToast(`ยกเลิกเอกสาร ${doc.id} และคืนสต็อกสินค้าเข้าคลังอัตโนมัติเรียบร้อยแล้ว`, 'warning');
  };

  // Create New Document Handler
  const handleCreateDocument = (e) => {
    e.preventDefault();
    const customer = customers.find(c => c.id === newDocForm.customerId);
    const product = products.find(p => p.id === newDocForm.productId);
    if (!customer || !product) return;

    const deductNow = newDocForm.type !== 'QT';
    if (deductNow) {
      setProducts(products.map(p => p.id === product.id ? { ...p, stock: Math.max(0, p.stock - Number(newDocForm.qty)) } : p));
    }

    const newId = `${newDocForm.type}-202611-00${documents.length + 1}`;
    const newDoc = {
      id: newId,
      type: newDocForm.type,
      typeName: DOC_TYPES[newDocForm.type].label,
      customerId: customer.id,
      customerName: customer.name,
      date: '2026-11-15',
      status: newDocForm.type === 'QT' ? 'รอลูกค้าอนุมัติ' : newDocForm.type === 'DO' ? 'จัดส่งแล้ว (ตัดสต็อก)' : newDocForm.type === 'INV' ? 'รอรับชำระเงิน' : 'ชำระเงินครบถ้วน',
      deliveryMode: newDocForm.deliveryMode,
      paymentMode: newDocForm.paymentMode,
      vatType: newDocForm.vatType,
      stockDeducted: deductNow,
      items: [
        {
          productId: product.id,
          name: product.name,
          qty: Number(newDocForm.qty),
          price: product.sellingPrice,
          cost: product.costPrice
        }
      ]
    };

    setDocuments([newDoc, ...documents]);
    setShowCreateDocModal(false);
    showToast(`สร้างเอกสารใหม่ ${newId} สำเร็จ!`);
  };

  // Add New Product Handler
  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProdForm.name.trim()) return;
    const item = {
      ...newProdForm,
      costPrice: Number(newProdForm.costPrice),
      sellingPrice: Number(newProdForm.sellingPrice),
      stock: Number(newProdForm.stock),
      minStock: Number(newProdForm.minStock)
    };
    setProducts([item, ...products]);
    setShowAddProductModal(false);
    showToast(`เพิ่มสินค้า ${item.id} (${item.name}) เข้าสู่ระบบคลังแล้ว`);
  };

  // Adjust Stock Pack Quantity or Min Threshold
  const handleAdjustStock = (productId, delta) => {
    setProducts(products.map(p => p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p));
    showToast(`อัปเดตจำนวนสต็อกรหัส ${productId} (${delta > 0 ? '+' + delta : delta} แพ็ก)`);
  };

  const handleUpdateMinStock = (productId, newMin) => {
    setProducts(products.map(p => p.id === productId ? { ...p, minStock: Math.max(0, Number(newMin)) } : p));
  };

  // Record Returned / Damaged Goods
  const handleAddReturn = (e) => {
    e.preventDefault();
    const prod = products.find(p => p.id === newReturnForm.productId);
    if (!prod) return;
    const qty = Number(newReturnForm.qty);
    const isRestock = newReturnForm.actionType === 'RESTOCK';

    if (isRestock) {
      setProducts(products.map(p => p.id === prod.id ? { ...p, stock: p.stock + qty } : p));
    }

    const newRet = {
      id: `RET-2611-0${returns.length + 1}`,
      date: '2026-11-15',
      refDoc: newReturnForm.refDoc,
      customerName: 'ลูกค้าอ้างอิงตามเอกสาร',
      productId: prod.id,
      productName: prod.name,
      qty,
      reason: newReturnForm.reason,
      action: isRestock ? `รับคืนเข้าสต็อกปกติ (+${qty} แพ็ก)` : 'ตัดเป็นสินค้าเสียหาย (Write-off ต้นทุน)',
      lossAmount: isRestock ? 0 : qty * prod.costPrice,
      recordedBy: roleInfo.name
    };

    setReturns([newRet, ...returns]);
    setShowReturnModal(false);
    showToast(`บันทึกรายการสินค้าตีกลับ/เสียหาย ${newRet.id} เรียบร้อยแล้ว`);
  };

  // Add Customer Requirement
  const handleAddRequirement = (e) => {
    e.preventDefault();
    const cust = customers.find(c => c.id === newReqForm.customerId);
    if (!cust || !newReqForm.title.trim()) return;

    const req = {
      id: `REQ-2611-0${requirements.length + 1}`,
      customerId: cust.id,
      customerName: cust.name,
      title: newReqForm.title,
      requestedItems: newReqForm.requestedItems,
      estimatedBudget: Number(newReqForm.estimatedBudget),
      dueDate: newReqForm.dueDate,
      status: 'รับความต้องการใหม่ (New)',
      linkedDoc: '-',
      assignedTo: 'พนักงานขาย (Sales)',
      note: newReqForm.note || '-'
    };

    setRequirements([req, ...requirements]);
    setShowReqModal(false);
    showToast(`บันทึกความต้องการลูกค้า ${req.id} สำเร็จ!`);
  };

  // Login Screen View (Requirement 9.1: มีระบบ Login ที่ปลอดภัย)
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-200">
              บค
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">ระบบบัญชาคลัง (BanchaKlang)</h1>
              <p className="text-xs text-slate-500">Stationery Inventory & Document System</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-5">
            กรุณาเลือกบทบาทผู้ใช้งาน (Role-Based Login) เพื่อเข้าสู่ระบบจัดการสต็อกและเอกสารธุรกิจเครื่องเขียน:
          </p>

          <div className="space-y-3 mb-6">
            {Object.values(ROLES).map(r => (
              <button
                key={r.id}
                onClick={() => setCurrentRole(r.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between ${
                  currentRole === r.id
                    ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="font-semibold text-slate-800 text-sm">{r.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{r.desc}</div>
                </div>
                <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${r.color}`}>
                  {r.badge}
                </span>
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setIsLoggedIn(true);
              showToast(`เข้าสู่ระบบสำเร็จในฐานะ: ${ROLES[currentRole].name}`);
            }}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition"
          >
            เข้าสู่ระบบ (Sign In)
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard ภาพรวม', icon: 'layout-dashboard', badge: null },
    { id: 'documents', label: 'เอกสารธุรกิจ (QT/DO/INV/REC)', icon: 'file-text', badge: documents.length },
    { id: 'inventory', label: 'คลังสินค้า & สินค้าตีกลับ', icon: 'package', badge: metrics.lowStockItems.length > 0 ? `เตือน ${metrics.lowStockItems.length}` : null },
    { id: 'customers', label: 'ลูกค้า & ความต้องการ (CRM)', icon: 'users', badge: requirements.length },
    { id: 'reports', label: 'รายงานกำไร-ขาดทุน (P&L)', icon: 'bar-chart-3', badge: null },
    { id: 'roles', label: 'สิทธิ์ผู้ใช้ & แผนโครงการ', icon: 'shield-check', badge: null }
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 toast-enter">
          <div className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 text-sm font-medium ${
            toast.type === 'warning'
              ? 'bg-amber-900 text-amber-50 border-amber-700'
              : toast.type === 'info'
              ? 'bg-indigo-900 text-white border-indigo-700'
              : 'bg-slate-900 text-white border-slate-700'
          }`}>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Left Sidebar Navigation */}
      <aside className="w-full lg:w-72 bg-slate-900 text-slate-100 flex-shrink-0 flex flex-col justify-between no-print">
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center font-bold text-white text-lg shadow-md">
                บค
              </div>
              <div>
                <div className="font-bold text-base tracking-wide text-white flex items-center gap-2">
                  บัญชาคลัง
                  <span className="text-[10px] bg-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-400/30">
                    v1.0 UI
                  </span>
                </div>
                <p className="text-xs text-slate-400">ระบบสต็อกและเอกสารเครื่องเขียน</p>
              </div>
            </div>
          </div>

          {/* Active User & Role Card */}
          <div className="p-4 mx-3 mt-4 rounded-xl bg-slate-800/90 border border-slate-700/80">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">สถานะสิทธิ์ปัจจุบัน</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${roleInfo.color}`}>
                {roleInfo.badge}
              </span>
            </div>
            <div className="text-sm font-semibold text-white">{roleInfo.user}</div>
            <div className="text-xs text-slate-400 mt-1 leading-relaxed">{roleInfo.desc}</div>
          </div>

          {/* Menu List */}
          <nav className="p-3 space-y-1 mt-2">
            {navItems.map(item => {
              const isAllowed = roleInfo.allowedTabs.includes(item.id);
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (!isAllowed) {
                      showToast(`บทบาท "${roleInfo.name}" ไม่มีสิทธิ์เข้าถึงหน้านี้ (สลับเป็นเจ้าของร้านเพื่อดู)`, 'warning');
                      return;
                    }
                    setActiveTab(item.id);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                      : isAllowed
                      ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-600 cursor-not-allowed opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <i data-lucide={item.icon} className="w-4 h-4"></i>
                    <span>{item.label}</span>
                  </div>
                  {!isAllowed ? (
                    <span className="text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded">จำกัดสิทธิ์</span>
                  ) : item.badge ? (
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                      String(item.badge).includes('เตือน')
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Info */}
        <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
          <div className="flex items-center justify-between">
            <span>สำรองฐานข้อมูล (Daily Backup)</span>
            <span className="text-emerald-400 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> ปกติ
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            PM: นางสาวถลัชนันท์ กิตติวงศ์สันติ
          </div>
          <button
            onClick={() => setIsLoggedIn(false)}
            className="w-full mt-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            สลับบัญชี / หน้า Login
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Role Switcher */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {navItems.find(n => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-slate-500">
              โครงการพัฒนาระบบจัดการสต็อกและเอกสารธุรกิจเครื่องเขียน (Stationery Inventory & Document System)
            </p>
          </div>

          {/* Interactive Role Switcher for Demo/UAT */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">จำลองสลับสิทธิ์ (Role Switcher):</span>
            {Object.values(ROLES).map(role => (
              <button
                key={role.id}
                onClick={() => handleRoleChange(role.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  currentRole === role.id
                    ? `${role.color} border-transparent shadow-sm`
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {role.name}
              </button>
            ))}
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="p-6 flex-1 overflow-y-auto tab-transition">
          {/* ==================== 1. DASHBOARD TAB ==================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-slate-900 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="inline-block text-xs uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full font-medium mb-2">
                    Real-Time Executive & Operation Dashboard
                  </span>
                  <h3 className="text-2xl font-bold">ยินดีต้อนรับสู่ระบบ "บัญชาคลัง"</h3>
                  <p className="text-sm text-indigo-100 mt-1">
                    ลดความซ้ำซ้อนของการออกเอกสาร 4 ขั้นตอน (QT → DO → INV → REC) พร้อมตัดสต็อกแบบแพ็กและคำนวณกำไรสุทธิอัตโนมัติ
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => {
                      setActiveTab('documents');
                      setShowCreateDocModal(true);
                    }}
                    className="px-4 py-2.5 bg-white text-indigo-700 hover:bg-indigo-50 font-semibold rounded-xl text-sm shadow-sm transition"
                  >
                    + ออกเอกสารธุรกิจใหม่
                  </button>
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="px-4 py-2.5 bg-indigo-500/30 hover:bg-indigo-500/40 border border-indigo-300/30 text-white font-medium rounded-xl text-sm transition"
                  >
                    เช็คสต็อกเครื่องเขียน
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>ยอดขายสุทธิ (ไม่รวม VAT)</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">+14.2% เดือนนี้</span>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-2">
                    ฿{formatCurrency(metrics.totalRevenue)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    คำนวณจากใบแจ้งหนี้ (INV) และใบเสร็จ (REC)
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>กำไรสุทธิ (Net Profit)</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      Margin {metrics.totalRevenue > 0 ? ((metrics.netProfit / metrics.totalRevenue) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-indigo-600 mt-2">
                    ฿{formatCurrency(metrics.netProfit)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    หักต้นทุนแพ็ก ฿{formatCurrency(metrics.totalCOGS)} & ของเสีย ฿{formatCurrency(metrics.damagedLoss)}
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>มูลค่าสต็อกคงเหลือ (ราคาทุน)</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{products.length} รหัสสินค้า</span>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-2">
                    ฿{formatCurrency(metrics.totalInventoryValue)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    นับสต็อกแบบแพ็ก/ลัง ตามรหัสสินค้าชัดเจน
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-rose-200/80 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-rose-600">
                    <span>แจ้งเตือนสต็อกต่ำกว่าเกณฑ์</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold">ต้องสั่งซื้อเพิ่ม</span>
                  </div>
                  <div className="text-2xl font-bold text-rose-600 mt-2">
                    {metrics.lowStockItems.length} รายการ
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    สินค้าคงเหลือ ≤ จุดแจ้งเตือนขั้นต่ำ (Min Threshold)
                  </div>
                </div>
              </div>

              {/* Document Workflow Tracker & Low Stock Alert */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Document Pipeline */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-bold text-slate-900">สถานะการไหลของเอกสารธุรกิจ (Document Workflow)</h4>
                      <p className="text-xs text-slate-500">ติดตามตั้งแต่เสนอราคา → ส่งของ (ตัดสต็อก) → แจ้งหนี้ → รับเงิน</p>
                    </div>
                    <button
                      onClick={() => setActiveTab('documents')}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      ดูเอกสารทั้งหมด →
                    </button>
                  </div>

                  {/* 4 Stage Pipeline Boxes */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                    {Object.values(DOC_TYPES).map((dt, idx) => {
                      const count = documents.filter(d => d.type === dt.code && d.status !== 'ยกเลิกเอกสาร (คืนสต็อกแล้ว)').length;
                      return (
                        <div key={dt.code} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 relative">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${dt.badge}`}>
                              {idx + 1}. {dt.code}
                            </span>
                            <span className="text-lg font-bold text-slate-900">{count}</span>
                          </div>
                          <div className="text-xs text-slate-600 font-medium truncate">{dt.label}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Recent Documents Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                          <th className="py-2.5 px-3">เลขที่เอกสาร</th>
                          <th className="py-2.5 px-3">ลูกค้า</th>
                          <th className="py-2.5 px-3">การส่ง/ชำระ</th>
                          <th className="py-2.5 px-3 text-right">ยอดสุทธิ (+VAT)</th>
                          <th className="py-2.5 px-3">สถานะ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {documents.slice(0, 4).map(doc => {
                          const totals = calcDocTotals(doc);
                          return (
                            <tr key={doc.id} className="hover:bg-slate-50">
                              <td className="py-3 px-3 font-semibold text-indigo-600">
                                <button onClick={() => setPreviewDoc(doc)} className="hover:underline">
                                  {doc.id}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-slate-800">{doc.customerName}</td>
                              <td className="py-3 px-3 text-xs text-slate-500">{doc.deliveryMode}</td>
                              <td className="py-3 px-3 text-right font-semibold">฿{formatCurrency(totals.grandTotal)}</td>
                              <td className="py-3 px-3">
                                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                                  doc.status.includes('ยกเลิก')
                                    ? 'bg-rose-100 text-rose-700'
                                    : doc.type === 'REC'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {doc.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Low Stock Alerts Box */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-bold text-slate-900">รายการแจ้งเตือนสต็อกใกล้หมด</h4>
                        <p className="text-xs text-slate-500">ตรวจสอบหน่วยแพ็กที่ต่ำกว่าเกณฑ์ขั้นต่ำ</p>
                      </div>
                      <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-100 text-rose-700">
                        {metrics.lowStockItems.length} รายการ
                      </span>
                    </div>

                    <div className="space-y-3">
                      {metrics.lowStockItems.map(item => (
                        <div key={item.id} className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/70 flex items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-rose-800 bg-rose-200/70 px-2 py-0.5 rounded">
                                {item.id}
                              </span>
                              <span className="text-xs text-slate-500">{item.location}</span>
                            </div>
                            <div className="text-sm font-semibold text-slate-800 mt-1">{item.name}</div>
                            <div className="text-xs text-rose-700 mt-0.5">
                              คงเหลือ <strong>{item.stock}</strong> {item.unit} (เกณฑ์ขั้นต่ำ {item.minStock})
                            </div>
                          </div>
                          <button
                            onClick={() => handleAdjustStock(item.id, 10)}
                            className="px-3 py-1.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-lg text-xs font-semibold flex-shrink-0 transition"
                          >
                            + เติม 10 แพ็ก
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="w-full mt-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
                  >
                    จัดการสต็อกและตั้งค่าแจ้งเตือนทั้งหมด →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. DOCUMENTS WORKFLOW TAB ==================== */}
          {activeTab === 'documents' && (
            <div className="space-y-6">
              {/* Header & Action Bar */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    ระบบออกเอกสารธุรกิจ 4 ประเภท (รองรับ VAT 7%, แบ่งส่ง/แบ่งชำระ และคืนสต็อกอัตโนมัติ)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    คลิกที่ปุ่ม "ส่งต่อสถานะ" เพื่อเลื่อนลำดับเอกสาร (QT → DO → INV → REC) หรือคลิก "พรีวิว A4" เพื่อพิมพ์เอกสาร
                  </p>
                </div>
                <button
                  onClick={() => setShowCreateDocModal(true)}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
                >
                  + สร้างเอกสารใหม่ (QT / DO / INV / REC)
                </button>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {[
                  { code: 'ALL', label: `ทั้งหมด (${documents.length})` },
                  { code: 'QT', label: '1. ใบเสนอราคา (QT)' },
                  { code: 'DO', label: '2. ใบส่งของ (DO - ตัดสต็อก)' },
                  { code: 'INV', label: '3. ใบแจ้งหนี้ (INV)' },
                  { code: 'REC', label: '4. ใบเสร็จ/ใบกำกับภาษี (REC)' }
                ].map(f => (
                  <button
                    key={f.code}
                    onClick={() => setDocFilter(f.code)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                      docFilter === f.code
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Document Cards / Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                        <th className="py-3.5 px-4">เลขที่ / ประเภท</th>
                        <th className="py-3.5 px-4">ลูกค้า / วันที่</th>
                        <th className="py-3.5 px-4">เงื่อนไขแบ่งส่ง / แบ่งชำระ</th>
                        <th className="py-3.5 px-4">สถานะสต็อก</th>
                        <th className="py-3.5 px-4 text-right">ยอดรวมสุทธิ</th>
                        <th className="py-3.5 px-4">สถานะเอกสาร</th>
                        <th className="py-3.5 px-4 text-right">การจัดการ (Workflow Actions)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {documents
                        .filter(d => docFilter === 'ALL' || d.type === docFilter)
                        .map(doc => {
                          const totals = calcDocTotals(doc);
                          const meta = DOC_TYPES[doc.type];
                          const isCancelled = doc.status.includes('ยกเลิก');
                          return (
                            <tr key={doc.id} className={`hover:bg-slate-50/80 ${isCancelled ? 'opacity-60 bg-slate-50' : ''}`}>
                              <td className="py-4 px-4">
                                <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded border mb-1 ${meta.badge}`}>
                                  {meta.label}
                                </span>
                                <div className="font-bold text-slate-900">{doc.id}</div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="font-semibold text-slate-800">{doc.customerName}</div>
                                <div className="text-xs text-slate-400">วันที่ออก: {doc.date}</div>
                              </td>
                              <td className="py-4 px-4 text-xs text-slate-600 space-y-1">
                                <div>🚚 <strong>การส่ง:</strong> {doc.deliveryMode}</div>
                                <div>💳 <strong>การชำระ:</strong> {doc.paymentMode}</div>
                              </td>
                              <td className="py-4 px-4">
                                {doc.stockDeducted ? (
                                  <span className="text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
                                    ตัดสต็อกแล้ว ({doc.items.reduce((s, i) => s + i.qty, 0)} แพ็ก)
                                  </span>
                                ) : (
                                  <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
                                    ยังไม่ตัดสต็อก
                                  </span>
                                )}
                              </td>
                              <td className="py-4 px-4 text-right">
                                <div className="font-bold text-slate-900">฿{formatCurrency(totals.grandTotal)}</div>
                                <div className="text-[11px] text-slate-400">{doc.vatType} (฿{formatCurrency(totals.vat)})</div>
                              </td>
                              <td className="py-4 px-4">
                                <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                                  isCancelled
                                    ? 'bg-rose-100 text-rose-700'
                                    : doc.type === 'REC'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-indigo-50 text-indigo-700'
                                }`}>
                                  {doc.status}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => setPreviewDoc(doc)}
                                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                                >
                                  🖨️ พรีวิว A4
                                </button>
                                {!isCancelled && meta.nextLabel && (
                                  <button
                                    onClick={() => handleAdvanceDoc(doc)}
                                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                                  >
                                    {meta.nextLabel} →
                                  </button>
                                )}
                                {!isCancelled && (
                                  <button
                                    onClick={() => handleCancelDocument(doc)}
                                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-xs font-medium transition"
                                    title="ยกเลิกเอกสารและคืนสต็อกอัตโนมัติ"
                                  >
                                    ยกเลิก/คืนสต็อก
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 3. INVENTORY & RETURNS TAB ==================== */}
          {activeTab === 'inventory' && (
            <div className="space-y-6">
              {/* Top Info & Action Buttons */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">
                      ระบบจัดการสต็อกเครื่องเขียน (ตัดเป็นแพ็กตามรหัสสินค้า), ต้นทุน และตั้งค่าแจ้งเตือน
                    </h3>
                    <span className="text-[11px] bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-semibold">
                      Out-of-Scope Rule: ไม่ตัดสต็อกย่อยรายชิ้น
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    รองรับการปรับจำนวนแพ็กคงเหลือ, ตั้งค่าจุดแจ้งเตือนสต็อกต่ำ (Min Stock Alert), และบันทึกสินค้าตีกลับ/เสียหาย
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setShowReturnModal(true)}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                  >
                    + บันทึกสินค้าตีกลับ / เสียหาย
                  </button>
                  <button
                    onClick={() => setShowAddProductModal(true)}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                  >
                    + เพิ่มรหัสสินค้าใหม่
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex items-center justify-between gap-4">
                <input
                  type="text"
                  value={searchStock}
                  onChange={e => setSearchStock(e.target.value)}
                  placeholder="ค้นหารหัสสินค้า (เช่น PEN-001, PAP-001) หรือชื่อสินค้าเครื่องเขียน..."
                  className="w-full max-w-md px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Inventory Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                        <th className="py-3.5 px-4">รหัสสินค้า</th>
                        <th className="py-3.5 px-4">ชื่อสินค้าเครื่องเขียน / หมวดหมู่</th>
                        <th className="py-3.5 px-4">หน่วยนับ (แพ็ก)</th>
                        <th className="py-3.5 px-4 text-right">ราคาทุน/แพ็ก</th>
                        <th className="py-3.5 px-4 text-right">ราคาขาย/แพ็ก</th>
                        <th className="py-3.5 px-4 text-center">คงเหลือ</th>
                        <th className="py-3.5 px-4 text-center">จุดเตือนขั้นต่ำ</th>
                        <th className="py-3.5 px-4 text-right">ปรับสต็อกด่วน</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {products
                        .filter(
                          p =>
                            p.id.toLowerCase().includes(searchStock.toLowerCase()) ||
                            p.name.toLowerCase().includes(searchStock.toLowerCase())
                        )
                        .map(prod => {
                          const isLow = prod.stock <= prod.minStock;
                          const margin = prod.sellingPrice - prod.costPrice;
                          return (
                            <tr key={prod.id} className="hover:bg-slate-50">
                              <td className="py-3.5 px-4 font-bold text-indigo-600">{prod.id}</td>
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-900">{prod.name}</div>
                                <div className="text-xs text-slate-400">
                                  {prod.category} • คลัง {prod.location}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md font-medium">
                                  {prod.unit}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right text-slate-600">
                                ฿{formatCurrency(prod.costPrice)}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="font-semibold text-slate-900">฿{formatCurrency(prod.sellingPrice)}</div>
                                <div className="text-[11px] text-emerald-600">กำไร +฿{margin}/แพ็ก</div>
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  isLow
                                    ? 'bg-rose-100 text-rose-700 border border-rose-300'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}>
                                  {prod.stock} {isLow ? '⚠️ ต่ำ' : ''}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <input
                                  type="number"
                                  value={prod.minStock}
                                  onChange={e => handleUpdateMinStock(prod.id, e.target.value)}
                                  className="w-16 text-center px-2 py-1 border border-slate-200 rounded-lg text-xs font-semibold"
                                  title="ตั้งค่าแจ้งเตือนขั้นต่ำ"
                                />
                              </td>
                              <td className="py-3.5 px-4 text-right space-x-1">
                                <button
                                  onClick={() => handleAdjustStock(prod.id, -1)}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
                                >
                                  -1 แพ็ก
                                </button>
                                <button
                                  onClick={() => handleAdjustStock(prod.id, 5)}
                                  className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold"
                                >
                                  +5 แพ็ก
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Returned & Damaged Goods History */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="font-bold text-slate-900">ประวัติการจัดการสินค้าตีกลับ / เสียหาย (Returned & Damaged Goods)</h4>
                    <p className="text-xs text-slate-500">
                      แยกการรับคืนเข้าสต็อกปกติ และการตัดจำหน่ายเป็นต้นทุนของเสีย (Write-off) เพื่อนำไปคำนวณกำไรสุทธิ
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                        <th className="py-2.5 px-3">รหัสรายการ / วันที่</th>
                        <th className="py-2.5 px-3">เอกสารอ้างอิง</th>
                        <th className="py-2.5 px-3">สินค้า (จำนวนแพ็ก)</th>
                        <th className="py-2.5 px-3">สาเหตุที่ตีกลับ/เสียหาย</th>
                        <th className="py-2.5 px-3">การจัดการสต็อก</th>
                        <th className="py-2.5 px-3 text-right">ผลกระทบต้นทุนเสียหาย</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {returns.map(ret => (
                        <tr key={ret.id}>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800">{ret.id}</div>
                            <div className="text-xs text-slate-400">{ret.date}</div>
                          </td>
                          <td className="py-3 px-3 font-medium text-indigo-600">{ret.refDoc}</td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-slate-800">{ret.productName}</div>
                            <div className="text-xs text-slate-500">จำนวน: {ret.qty} แพ็ก</div>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600">{ret.reason}</td>
                          <td className="py-3 px-3">
                            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                              ret.lossAmount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {ret.action}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-rose-600">
                            {ret.lossAmount > 0 ? `-฿${formatCurrency(ret.lossAmount)}` : '฿0.00'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 4. CUSTOMERS & REQUIREMENT TRACKING TAB ==================== */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    ระบบจัดการลูกค้าและความต้องการลูกค้า (Customer & Requirement Tracking)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    บันทึกความต้องการสั่งซื้อเครื่องเขียนของลูกค้า ตรวจสอบสต็อก และเชื่อมโยงไปยังใบเสนอราคา (QT)
                  </p>
                </div>
                <button
                  onClick={() => setShowReqModal(true)}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                >
                  + บันทึกความต้องการลูกค้าใหม่ (Requirement)
                </button>
              </div>

              {/* Requirement Tracking Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {requirements.map(req => (
                  <div key={req.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded">
                          {req.id}
                        </span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          req.status.includes('ปิดการขาย')
                            ? 'bg-emerald-100 text-emerald-700'
                            : req.status.includes('รอตรวจ')
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}>
                          {req.status}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">{req.title}</h4>
                      <div className="text-xs font-medium text-slate-600 mt-1">🏢 {req.customerName}</div>

                      <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
                        <div><strong>รายการที่ต้องการ:</strong> {req.requestedItems}</div>
                        <div><strong>หมายเหตุ:</strong> {req.note}</div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400">งบประมาณประเมิน:</span>
                        <div className="font-bold text-slate-900 text-sm">฿{formatCurrency(req.estimatedBudget)}</div>
                      </div>
                      <button
                        onClick={() => {
                          setNewDocForm({ ...newDocForm, type: 'QT', customerId: req.customerId });
                          setShowCreateDocModal(true);
                        }}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold transition"
                      >
                        สร้างใบเสนอราคา (QT) →
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Customer Directory Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                <h4 className="font-bold text-slate-900 mb-3">ทะเบียนฐานข้อมูลลูกค้า (Customer Master Data)</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                        <th className="py-2.5 px-3">รหัสลูกค้า</th>
                        <th className="py-2.5 px-3">ชื่อหน่วยงาน / ร้านค้า</th>
                        <th className="py-2.5 px-3">ผู้ติดต่อ / โทรศัพท์</th>
                        <th className="py-2.5 px-3">เลขประจำตัวผู้เสียภาษี</th>
                        <th className="py-2.5 px-3">เครดิตเทอม</th>
                        <th className="py-2.5 px-3 text-right">ยอดซื้อสะสม</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customers.map(c => (
                        <tr key={c.id}>
                          <td className="py-3 px-3 font-bold text-indigo-600">{c.id}</td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900">{c.name}</div>
                            <div className="text-xs text-slate-400">{c.address}</div>
                          </td>
                          <td className="py-3 px-3 text-xs">
                            <div className="font-medium text-slate-800">{c.contactName}</div>
                            <div className="text-slate-500">{c.phone}</div>
                          </td>
                          <td className="py-3 px-3 text-xs font-mono text-slate-600">{c.taxId}</td>
                          <td className="py-3 px-3">
                            <span className="text-xs bg-slate-100 px-2.5 py-1 rounded-md font-medium">{c.creditTerm}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900">
                            ฿{formatCurrency(c.totalPurchase)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 5. PROFIT & LOSS ANALYTICS TAB ==================== */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    รายงานเชิงวิเคราะห์และงบกำไร-ขาดทุนสุทธิ (Profit & Loss Statement)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    คำนวณอัตโนมัติจากรายได้เอกสารขาย หักต้นทุนสินค้าต่อแพ็ก (COGS) และหักมูลค่าสินค้าเสียหาย (Write-off)
                  </p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition"
                >
                  🖨️ พิมพ์รายงานผู้บริหาร
                </button>
              </div>

              {/* Income Statement Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
                  <h4 className="font-bold text-slate-900 mb-4 border-b border-slate-100 pb-3">
                    สรุปงบกำไร-ขาดทุน (ประจำเดือน พฤศจิกายน 2026)
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">1. รายได้จากการขายสุทธิ (Net Sales - ไม่รวม VAT)</span>
                      <span className="font-bold text-slate-900">฿{formatCurrency(metrics.totalRevenue)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">2. หัก: ต้นทุนสินค้าที่ขาย (Cost of Goods Sold - แพ็ก)</span>
                      <span className="font-semibold text-rose-600">-฿{formatCurrency(metrics.totalCOGS)}</span>
                    </div>
                    <div className="flex justify-between py-2.5 bg-slate-50 px-3 rounded-lg font-semibold">
                      <span>กำไรขั้นต้น (Gross Profit)</span>
                      <span className="text-slate-900">฿{formatCurrency(metrics.grossProfit)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">3. หัก: ต้นทุนสินค้าตีกลับที่ชำรุดเสียหาย (Write-off Loss)</span>
                      <span className="font-semibold text-rose-600">-฿{formatCurrency(metrics.damagedLoss)}</span>
                    </div>
                    <div className="flex justify-between py-3.5 bg-indigo-50 px-4 rounded-xl border border-indigo-200 text-base font-bold text-indigo-900">
                      <span>กำไรสุทธิ (Net Profit)</span>
                      <span>฿{formatCurrency(metrics.netProfit)}</span>
                    </div>
                  </div>
                </div>

                {/* Margin Breakdown by Product */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
                  <h4 className="font-bold text-slate-900 mb-4 border-b border-slate-100 pb-3">
                    วิเคราะห์อัตรากำไรต่อแพ็กแยกตามรายการสินค้า
                  </h4>
                  <div className="space-y-3">
                    {products.slice(0, 5).map(p => {
                      const profitPerPack = p.sellingPrice - p.costPrice;
                      const marginPct = ((profitPerPack / p.sellingPrice) * 100).toFixed(1);
                      return (
                        <div key={p.id} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-slate-800">{p.id}: {p.name}</span>
                            <span className="font-bold text-emerald-600">
                              +฿{profitPerPack}/แพ็ก ({marginPct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 rounded-full"
                              style={{ width: `${Math.min(100, marginPct * 2)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 6. ROLES & PROJECT PLAN TAB ==================== */}
          {activeTab === 'roles' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base mb-1">
                  ตารางกำหนดสิทธิ์ผู้ใช้งาน (Role-Based Access Control) ตามเอกสาร Project Plan
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  ครอบคลุมกลุ่มผู้มีส่วนได้ส่วนเสียหลัก (Key Stakeholders) ทั้ง 3 กลุ่ม เพื่อลดความซ้ำซ้อนและรองรับการขยายทีม
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.values(ROLES).map(r => (
                    <div key={r.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                      <span className={`inline-block text-xs px-2.5 py-0.5 rounded-full font-semibold mb-2 ${r.color}`}>
                        {r.badge}
                      </span>
                      <h4 className="font-bold text-slate-900">{r.name}</h4>
                      <p className="text-xs text-slate-600 mt-1">{r.desc}</p>
                      <button
                        onClick={() => handleRoleChange(r.id)}
                        className="mt-3 w-full py-2 bg-white hover:bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-lg text-xs font-semibold transition"
                      >
                        ทดลองใช้สิทธิ์นี้
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6-Week Master Schedule from PDF */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
                <h4 className="font-bold text-slate-900 mb-4">
                  แผนการดำเนินงานโครงการ 6 สัปดาห์ (High-Level Project Milestone & Master Schedule)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50">
                    <div className="font-bold text-emerald-800 mb-1">สัปดาห์ที่ 1 - 2</div>
                    <div className="text-slate-700">ออกแบบโครงสร้างฐานข้อมูล (ลูกค้า/สินค้า/ต้นทุน), UI Dashboard และระบบสิทธิ์</div>
                  </div>
                  <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50">
                    <div className="font-bold text-indigo-800 mb-1">สัปดาห์ที่ 3 - 4</div>
                    <div className="text-slate-700">พัฒนาระบบจัดการเอกสาร 4 ประเภท (Document Workflow), ระบบภาษี VAT และระบบสต็อก</div>
                  </div>
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50">
                    <div className="font-bold text-amber-800 mb-1">สัปดาห์ที่ 5</div>
                    <div className="text-slate-700">พัฒนาระบบรายงานกำไร-ขาดทุน, ทดสอบภายใน และส่งให้ลูกค้าทดสอบ (UAT)</div>
                  </div>
                  <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/50">
                    <div className="font-bold text-purple-800 mb-1">สัปดาห์ที่ 6</div>
                    <div className="text-slate-700">แก้ไขข้อบกพร่องหลัง UAT, ติดตั้งบนเซิร์ฟเวอร์พร้อม Daily Backup และส่งมอบงาน (Go-Live)</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================== MODAL 1: A4 DOCUMENT PRINT PREVIEW ==================== */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden my-8">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between no-print">
              <div className="font-bold text-sm">
                พรีวิวเอกสารขนาด A4: {previewDoc.id} ({previewDoc.typeName})
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
                >
                  🖨️ สั่งพิมพ์ / บันทึก PDF
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>

            {/* Printable A4 Sheet */}
            {(() => {
              const t = calcDocTotals(previewDoc);
              return (
                <div id="a4-print-area" className="p-8 text-slate-800 space-y-6">
                  <div className="flex justify-between items-start border-b border-slate-200 pb-5">
                    <div>
                      <h2 className="text-xl font-bold text-indigo-900">ร้านบัญชาคลัง เครื่องเขียนและอุปกรณ์สำนักงาน</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        88/9 ถนนพระราม 9 แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310 | เลขผู้เสียภาษี: 0105569000112
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="inline-block px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold text-sm">
                        {previewDoc.typeName}
                      </div>
                      <div className="text-xs text-slate-600 mt-2">
                        <strong>เลขที่เอกสาร:</strong> {previewDoc.id}<br />
                        <strong>วันที่:</strong> {previewDoc.date}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <div className="text-slate-400 uppercase font-semibold mb-1">ข้อมูลลูกค้า (Customer)</div>
                      <div className="font-bold text-slate-900 text-sm">{previewDoc.customerName}</div>
                      <div className="text-slate-600 mt-0.5">รหัสอ้างอิง: {previewDoc.customerId}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 uppercase font-semibold mb-1">เงื่อนไขการส่งและชำระเงิน</div>
                      <div><strong>การจัดส่ง:</strong> {previewDoc.deliveryMode}</div>
                      <div><strong>การชำระเงิน:</strong> {previewDoc.paymentMode}</div>
                      <div><strong>สถานะ:</strong> {previewDoc.status}</div>
                    </div>
                  </div>

                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-y border-slate-300 text-slate-700">
                        <th className="py-2.5 px-3">ลำดับ</th>
                        <th className="py-2.5 px-3">รหัสสินค้า</th>
                        <th className="py-2.5 px-3">รายการสินค้า (หน่วยแพ็ก)</th>
                        <th className="py-2.5 px-3 text-center">จำนวน (แพ็ก)</th>
                        <th className="py-2.5 px-3 text-right">ราคา/แพ็ก</th>
                        <th className="py-2.5 px-3 text-right">จำนวนเงิน</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {previewDoc.items.map((item, i) => (
                        <tr key={i}>
                          <td className="py-2.5 px-3">{i + 1}</td>
                          <td className="py-2.5 px-3 font-semibold">{item.productId}</td>
                          <td className="py-2.5 px-3">{item.name}</td>
                          <td className="py-2.5 px-3 text-center">{item.qty}</td>
                          <td className="py-2.5 px-3 text-right">฿{formatCurrency(item.price)}</td>
                          <td className="py-2.5 px-3 text-right font-semibold">฿{formatCurrency(item.qty * item.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="flex justify-end">
                    <div className="w-64 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">รวมเป็นเงิน (Subtotal):</span>
                        <span className="font-semibold">฿{formatCurrency(t.subTotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">ภาษีมูลค่าเพิ่ม ({previewDoc.vatType}):</span>
                        <span className="font-semibold">฿{formatCurrency(t.vat)}</span>
                      </div>
                      <div className="flex justify-between py-2 border-t border-slate-300 text-sm font-bold text-indigo-900">
                        <span>ยอดรวมสุทธิ (Grand Total):</span>
                        <span>฿{formatCurrency(t.grandTotal)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: CREATE NEW DOCUMENT ==================== */}
      {showCreateDocModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
            <h3 className="font-bold text-lg text-slate-900 mb-4">ออกเอกสารธุรกิจใหม่ (QT / DO / INV / REC)</h3>
            <form onSubmit={handleCreateDocument} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ประเภทเอกสาร</label>
                  <select
                    value={newDocForm.type}
                    onChange={e => setNewDocForm({ ...newDocForm, type: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  >
                    <option value="QT">ใบเสนอราคา (QT)</option>
                    <option value="DO">ใบส่งของ (DO - ตัดสต็อก)</option>
                    <option value="INV">ใบแจ้งหนี้ (INV)</option>
                    <option value="REC">ใบเสร็จรับเงิน/ใบกำกับภาษี (REC)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">รูปแบบภาษี (VAT)</label>
                  <select
                    value={newDocForm.vatType}
                    onChange={e => setNewDocForm({ ...newDocForm, vatType: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  >
                    <option value="แยก VAT 7%">แยก VAT 7%</option>
                    <option value="รวม VAT 7%">รวม VAT 7%</option>
                    <option value="ไม่มี VAT">ไม่มี VAT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">เลือกลูกค้า</label>
                <select
                  value={newDocForm.customerId}
                  onChange={e => setNewDocForm({ ...newDocForm, customerId: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.creditTerm})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">เงื่อนไขการแบ่งส่ง</label>
                  <select
                    value={newDocForm.deliveryMode}
                    onChange={e => setNewDocForm({ ...newDocForm, deliveryMode: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  >
                    <option value="ส่งครบครั้งเดียว (1/1)">ส่งครบครั้งเดียว (1/1)</option>
                    <option value="แบ่งส่งรอบที่ 1/2">แบ่งส่งรอบที่ 1/2</option>
                    <option value="แบ่งส่งรอบที่ 2/2">แบ่งส่งรอบที่ 2/2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">เงื่อนไขการแบ่งชำระ</label>
                  <select
                    value={newDocForm.paymentMode}
                    onChange={e => setNewDocForm({ ...newDocForm, paymentMode: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  >
                    <option value="ชำระเต็มจำนวน (100%)">ชำระเต็มจำนวน (100%)</option>
                    <option value="แบ่งชำระงวดที่ 1/2 (50%)">แบ่งชำระงวดที่ 1/2 (50%)</option>
                    <option value="เครดิต 30 วัน">เครดิต 30 วัน</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">สินค้า (หน่วยแพ็ก)</label>
                  <select
                    value={newDocForm.productId}
                    onChange={e => setNewDocForm({ ...newDocForm, productId: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  >
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.id} - {p.name} (คงเหลือ {p.stock})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">จำนวน (แพ็ก)</label>
                  <input
                    type="number"
                    min="1"
                    value={newDocForm.qty}
                    onChange={e => setNewDocForm({ ...newDocForm, qty: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateDocModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-medium"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold"
                >
                  บันทึกและออกเอกสาร
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: ADD PRODUCT ==================== */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
            <h3 className="font-bold text-lg text-slate-900 mb-4">เพิ่มรหัสสินค้าเครื่องเขียนใหม่ (หน่วยแพ็ก)</h3>
            <form onSubmit={handleAddProduct} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">รหัสสินค้า</label>
                  <input
                    type="text"
                    required
                    value={newProdForm.id}
                    onChange={e => setNewProdForm({ ...newProdForm, id: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">หน่วยนับแพ็ก</label>
                  <input
                    type="text"
                    required
                    value={newProdForm.unit}
                    onChange={e => setNewProdForm({ ...newProdForm, unit: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อสินค้าเครื่องเขียน</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ดินสอไม้ 2B แพ็ก 12 แท่ง"
                  value={newProdForm.name}
                  onChange={e => setNewProdForm({ ...newProdForm, name: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ราคาทุนต่อแพ็ก (บาท)</label>
                  <input
                    type="number"
                    required
                    value={newProdForm.costPrice}
                    onChange={e => setNewProdForm({ ...newProdForm, costPrice: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ราคาขายต่อแพ็ก (บาท)</label>
                  <input
                    type="number"
                    required
                    value={newProdForm.sellingPrice}
                    onChange={e => setNewProdForm({ ...newProdForm, sellingPrice: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">จำนวนสต็อกเริ่มต้น (แพ็ก)</label>
                  <input
                    type="number"
                    required
                    value={newProdForm.stock}
                    onChange={e => setNewProdForm({ ...newProdForm, stock: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">จุดแจ้งเตือนขั้นต่ำ (แพ็ก)</label>
                  <input
                    type="number"
                    required
                    value={newProdForm.minStock}
                    onChange={e => setNewProdForm({ ...newProdForm, minStock: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
                  บันทึกสินค้า
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 4: RETURNED / DAMAGED GOODS ==================== */}
      {showReturnModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
            <h3 className="font-bold text-lg text-slate-900 mb-4">บันทึกสินค้าตีกลับ / สินค้าเสียหาย</h3>
            <form onSubmit={handleAddReturn} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">เลือกสินค้า</label>
                <select
                  value={newReturnForm.productId}
                  onChange={e => setNewReturnForm({ ...newReturnForm, productId: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">เอกสารอ้างอิง</label>
                  <input
                    type="text"
                    value={newReturnForm.refDoc}
                    onChange={e => setNewReturnForm({ ...newReturnForm, refDoc: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">จำนวน (แพ็ก)</label>
                  <input
                    type="number"
                    min="1"
                    value={newReturnForm.qty}
                    onChange={e => setNewReturnForm({ ...newReturnForm, qty: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">สาเหตุ</label>
                <input
                  type="text"
                  required
                  value={newReturnForm.reason}
                  onChange={e => setNewReturnForm({ ...newReturnForm, reason: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">การจัดการ</label>
                <select
                  value={newReturnForm.actionType}
                  onChange={e => setNewReturnForm({ ...newReturnForm, actionType: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                >
                  <option value="RESTOCK">สภาพสมบูรณ์ - รับคืนเข้าสต็อกปกติ (+แพ็ก)</option>
                  <option value="WRITEOFF">สินค้าชำรุดเสียหาย - ตัดเป็นต้นทุนของเสีย (Write-off)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-white font-semibold">
                  บันทึกรายการ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 5: ADD CUSTOMER REQUIREMENT ==================== */}
      {showReqModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
            <h3 className="font-bold text-lg text-slate-900 mb-4">บันทึกความต้องการลูกค้า (Requirement Tracking)</h3>
            <form onSubmit={handleAddRequirement} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ลูกค้า</label>
                <select
                  value={newReqForm.customerId}
                  onChange={e => setNewReqForm({ ...newReqForm, customerId: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">หัวข้อความต้องการสั่งซื้อ</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ขอใบเสนอราคาชุดเครื่องเขียนเปิดเทอม"
                  value={newReqForm.title}
                  onChange={e => setNewReqForm({ ...newReqForm, title: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">รายการสินค้าและจำนวนแพ็กที่ต้องการ</label>
                <textarea
                  rows="2"
                  required
                  placeholder="เช่น กระดาษ A4 15 ลัง, ปากกาเจล 20 แพ็ก"
                  value={newReqForm.requestedItems}
                  onChange={e => setNewReqForm({ ...newReqForm, requestedItems: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">งบประมาณประเมิน (บาท)</label>
                  <input
                    type="number"
                    value={newReqForm.estimatedBudget}
                    onChange={e => setNewReqForm({ ...newReqForm, estimatedBudget: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">วันที่ต้องการใช้งาน</label>
                  <input
                    type="date"
                    value={newReqForm.dueDate}
                    onChange={e => setNewReqForm({ ...newReqForm, dueDate: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowReqModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700"
                >
                  ยกเลิก
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
                  บันทึกความต้องการ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
