// ข้อมูลจำลองเริ่มต้นสำหรับระบบ "บัญชาคลัง" (BanchaKlang Stationery Inventory & Document System)

window.INITIAL_COMPANY = {
  nameTh: 'ห้างหุ้นส่วนจำกัด บัญชาคลัง เครื่องเขียนและอุปกรณ์สำนักงาน',
  nameEn: 'BANCHAKLANG STATIONERY & OFFICE SUPPLY LTD., PART.',
  branch: 'สำนักงานใหญ่',
  address: '88/9 ถนนพระราม 9 แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพมหานคร 10310',
  phone: '02-987-6543, 089-123-4567',
  email: 'sales@banchaklang.co.th',
  taxId: '0105569000112',
  logoDataUrl: '',
  bankName: 'ธนาคารกสิกรไทย (KBANK)',
  bankBranch: 'สาขาพระราม 9',
  bankAccountName: 'หจก. บัญชาคลัง เครื่องเขียนและอุปกรณ์สำนักงาน',
  bankAccountNo: '045-8-12345-6',
  promptPay: '0105569000112',
  authorizedSigner: 'นางสาวถลัชนันท์ กิตติวงศ์สันติ',
  signerTitle: 'ผู้จัดการ / ผู้มีอำนาจลงนาม',
  defaultNote: 'ยืนราคา 30 วัน นับจากวันที่เสนอราคา • กรณีโอนชำระเงินกรุณาส่งหลักฐานการโอนพร้อมระบุเลขที่เอกสาร'
};

window.INITIAL_DOC_SETTINGS = {
  dateFormat: 'YYYYMM', // 'YYYYMM' | 'YYMM' | 'YYYY' | 'NONE'
  separator: '-',
  digits: 3,
  prefixes: {
    QT: 'QT',
    DO: 'DO',
    INV: 'INV',
    REC: 'REC'
  },
  nextSeq: {
    QT: 5,
    DO: 4,
    INV: 3,
    REC: 2
  }
};

window.INITIAL_PRODUCTS = [
  {
    id: 'PEN-001',
    name: 'ปากกาลูกลื่นเจล 0.5 มม. สีน้ำเงิน (แพ็ก 12 ด้าม)',
    category: 'หมวดปากกาและอุปกรณ์เขียน',
    unit: 'แพ็ก (12 ด้าม)',
    costPrice: 95,
    sellingPrice: 150,
    stock: 48,
    minStock: 15,
    location: 'โซน A-01'
  },
  {
    id: 'PEN-002',
    name: 'ปากกาไวท์บอร์ด 4 สี หัวกลม (แพ็ก 10 กล่อง)',
    category: 'หมวดปากกาและอุปกรณ์เขียน',
    unit: 'แพ็ก (10 กล่อง)',
    costPrice: 420,
    sellingPrice: 650,
    stock: 8,
    minStock: 10,
    location: 'โซน A-02'
  },
  {
    id: 'PAP-001',
    name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)',
    category: 'หมวดกระดาษและสมุด',
    unit: 'ลัง (5 รีม)',
    costPrice: 460,
    sellingPrice: 590,
    stock: 65,
    minStock: 20,
    location: 'โซน B-01'
  },
  {
    id: 'PAP-002',
    name: 'สมุดปกอ่อนเส้นบรรทัด 80 แผ่น (แพ็ก 24 เล่ม)',
    category: 'หมวดกระดาษและสมุด',
    unit: 'แพ็ก (24 เล่ม)',
    costPrice: 310,
    sellingPrice: 480,
    stock: 12,
    minStock: 15,
    location: 'โซน B-03'
  },
  {
    id: 'FIL-001',
    name: 'แฟ้มสันกว้าง 3 นิ้ว ปกพีพี A4 (แพ็ก 6 แฟ้ม)',
    category: 'หมวดแฟ้มและจัดเก็บ',
    unit: 'แพ็ก (6 แฟ้ม)',
    costPrice: 280,
    sellingPrice: 420,
    stock: 22,
    minStock: 10,
    location: 'โซน C-01'
  },
  {
    id: 'OFF-001',
    name: 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ก 24 กล่องเล็ก)',
    category: 'หมวดอุปกรณ์สำนักงาน',
    unit: 'แพ็ก (24 กล่อง)',
    costPrice: 140,
    sellingPrice: 220,
    stock: 5,
    minStock: 12,
    location: 'โซน D-02'
  },
  {
    id: 'OFF-002',
    name: 'เทปกาวใสแกนใหญ่ 2 นิ้ว (แพ็ก 6 ม้วน)',
    category: 'หมวดอุปกรณ์สำนักงาน',
    unit: 'แพ็ก (6 ม้วน)',
    costPrice: 125,
    sellingPrice: 195,
    stock: 34,
    minStock: 10,
    location: 'โซน D-04'
  }
];

window.INITIAL_CUSTOMERS = [
  {
    id: 'CUS-001',
    name: 'โรงเรียนสาธิตวิทยาการ',
    type: 'สถานศึกษา',
    contactName: 'อ.พรทิพย์ ฝ่ายพัสดุ',
    phone: '02-555-1234',
    taxId: '0994000158721',
    creditTerm: '30 วัน',
    defaultVat: 'แยก VAT 7%',
    address: '128 ถ.พหลโยธิน แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900',
    totalPurchase: 84500
  },
  {
    id: 'CUS-002',
    name: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
    type: 'บริษัทเอกชน',
    contactName: 'คุณกิตติพงศ์ (จัดซื้อ)',
    phone: '081-922-4588',
    taxId: '0105561029483',
    creditTerm: '15 วัน',
    defaultVat: 'รวม VAT 7%',
    address: '55/9 อาคารสาทรธานี ถ.สาทรเหนือ เขตบางรัก กรุงเทพฯ 10500',
    totalPurchase: 62300
  },
  {
    id: 'CUS-003',
    name: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
    type: 'ร้านค้าปลีก-ส่ง',
    contactName: 'เฮียสมชาย',
    phone: '089-441-7790',
    taxId: '0135548001920',
    creditTerm: 'เงินสด / 7 วัน',
    defaultVat: 'ไม่มี VAT',
    address: '99/14 ตลาดรังสิต ต.ประชาธิปัตย์ อ.ธัญบุรี จ.ปทุมธานี 12130',
    totalPurchase: 41800
  }
];

window.INITIAL_REQUIREMENTS = [
  {
    id: 'REQ-2611-01',
    customerId: 'CUS-001',
    customerName: 'โรงเรียนสาธิตวิทยาการ',
    title: 'จัดซื้อชุดเครื่องเขียนและกระดาษ A4 ประจำภาคเรียนที่ 2',
    requestedItems: 'กระดาษ A4 20 ลัง, ปากกาลูกลื่น 15 แพ็ก, ปากกาไวท์บอร์ด 5 แพ็ก',
    estimatedBudget: 18500,
    dueDate: '2026-11-28',
    stage: 'รอลูกค้าอนุมัติ',
    linkedDoc: 'QT-202611-004',
    assignedTo: 'พนักงานขาย (Sales)',
    note: 'ต้องการแบ่งส่ง 2 รอบ (ต้นเทอมและกลางเทอม)'
  },
  {
    id: 'REQ-2611-02',
    customerId: 'CUS-002',
    customerName: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
    title: 'สั่งซื้อแฟ้มสันกว้างและอุปกรณ์สำนักงานประจำไตรมาส',
    requestedItems: 'แฟ้มสันกว้าง 10 แพ็ก, ลวดเย็บกระดาษ 8 แพ็ก, เทปกาวใส 10 แพ็ก',
    estimatedBudget: 7910,
    dueDate: '2026-11-25',
    stage: 'กำลังทำใบเสนอราคา',
    linkedDoc: '-',
    assignedTo: 'พนักงานขาย (Sales)',
    note: 'ลวดเย็บกระดาษสต็อกมีไม่พอ รอรับของเข้าก่อนยืนยัน'
  },
  {
    id: 'REQ-2611-03',
    customerId: 'CUS-003',
    customerName: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
    title: 'สั่งสมุดปกอ่อนและปากกาลูกลื่นล็อตใหม่',
    requestedItems: 'สมุดปกอ่อน 10 แพ็ก, ปากกาลูกลื่นเจล 20 แพ็ก',
    estimatedBudget: 7800,
    dueDate: '2026-11-16',
    stage: 'ปิดการขาย',
    linkedDoc: 'REC-202611-001',
    assignedTo: 'พนักงานขาย (Sales)',
    note: 'รับสินค้าและชำระเต็มจำนวนเรียบร้อย'
  },
  {
    id: 'REQ-2611-04',
    customerId: 'CUS-001',
    customerName: 'โรงเรียนสาธิตวิทยาการ',
    title: 'ขอราคาเทปกาวใสและแฟ้มสำหรับงานกีฬาสี',
    requestedItems: 'เทปกาวใส 12 แพ็ก, แฟ้มสันกว้าง 5 แพ็ก',
    estimatedBudget: 4440,
    dueDate: '2026-12-05',
    stage: 'รับเรื่องแล้ว',
    linkedDoc: '-',
    assignedTo: 'พนักงานขาย (Sales)',
    note: 'ลูกค้าโทรแจ้งความต้องการเบื้องต้น รอเช็กราคาพิเศษ'
  }
];

window.INITIAL_DOCUMENTS = [
  {
    id: 'REC-202611-001',
    type: 'REC',
    typeName: 'ใบเสร็จรับเงิน/ใบกำกับภาษี',
    customerId: 'CUS-003',
    customerName: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
    date: '2026-11-10',
    dueDate: '2026-11-17',
    status: 'ชำระเงินครบถ้วน',
    deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
    paymentMode: 'ชำระเต็มจำนวน (100%)',
    vatType: 'ไม่มี VAT',
    stockDeducted: true,
    deliveredPacks: 30,
    paidAmount: 7800,
    deliveryLogs: [{ date: '2026-11-10', qty: 30, note: 'จัดส่งครบเต็มจำนวนรอบเดียว', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
    paymentLogs: [{ date: '2026-11-10', amount: 7800, method: 'โอนผ่านธนาคาร', note: 'ชำระเต็มจำนวน', by: 'คุณนภัสสร (ฝ่ายขาย)' }],
    items: [
      { productId: 'PAP-002', name: 'สมุดปกอ่อนเส้นบรรทัด 80 แผ่น (แพ็ก 24 เล่ม)', qty: 10, price: 480, cost: 310 },
      { productId: 'PEN-001', name: 'ปากกาลูกลื่นเจล 0.5 มม. สีน้ำเงิน (แพ็ก 12 ด้าม)', qty: 20, price: 150, cost: 95 }
    ]
  },
  {
    id: 'INV-202611-002',
    type: 'INV',
    typeName: 'ใบแจ้งหนี้ (Invoice)',
    customerId: 'CUS-002',
    customerName: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
    date: '2026-11-12',
    dueDate: '2026-11-27',
    status: 'แบ่งชำระบางส่วน',
    deliveryMode: 'ส่งครบแล้ว (1/1)',
    paymentMode: 'แบ่งชำระงวดที่ 1/2 (50%)',
    vatType: 'รวม VAT 7%',
    stockDeducted: true,
    deliveredPacks: 23,
    paidAmount: 6105,
    deliveryLogs: [{ date: '2026-11-12', qty: 23, note: 'ส่งครบทั้ง 2 รายการ', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
    paymentLogs: [{ date: '2026-11-13', amount: 6105, method: 'โอนผ่านธนาคาร', note: 'ชำระงวดที่ 1 (50%)', by: 'คุณนภัสสร (ฝ่ายขาย)' }],
    items: [
      { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 15, price: 590, cost: 460 },
      { productId: 'FIL-001', name: 'แฟ้มสันกว้าง 3 นิ้ว ปกพีพี A4 (แพ็ก 6 แฟ้ม)', qty: 8, price: 420, cost: 280 }
    ]
  },
  {
    id: 'DO-202611-003',
    type: 'DO',
    typeName: 'ใบส่งของ (Delivery Order)',
    customerId: 'CUS-001',
    customerName: 'โรงเรียนสาธิตวิทยาการ',
    date: '2026-11-14',
    dueDate: '2026-12-14',
    status: 'แบ่งส่งบางส่วน',
    deliveryMode: 'แบ่งส่งรอบที่ 1/2',
    paymentMode: 'เครดิต 30 วัน',
    vatType: 'แยก VAT 7%',
    stockDeducted: true,
    deliveredPacks: 8,
    paidAmount: 0,
    deliveryLogs: [{ date: '2026-11-14', qty: 8, note: 'ส่งรอบที่ 1 (กระดาษ A4 6 ลัง, ไวท์บอร์ด 2 แพ็ก)', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
    paymentLogs: [],
    items: [
      { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 10, price: 590, cost: 460 },
      { productId: 'PEN-002', name: 'ปากกาไวท์บอร์ด 4 สี หัวกลม (แพ็ก 10 กล่อง)', qty: 4, price: 650, cost: 420 }
    ]
  },
  {
    id: 'QT-202611-004',
    type: 'QT',
    typeName: 'ใบเสนอราคา (Quotation)',
    customerId: 'CUS-001',
    customerName: 'โรงเรียนสาธิตวิทยาการ',
    date: '2026-11-15',
    dueDate: '2026-12-15',
    status: 'รอลูกค้าอนุมัติ',
    deliveryMode: 'แบ่งส่งรอบที่ 1/2',
    paymentMode: 'เครดิต 30 วัน',
    vatType: 'แยก VAT 7%',
    stockDeducted: false,
    deliveredPacks: 0,
    paidAmount: 0,
    deliveryLogs: [],
    paymentLogs: [],
    items: [
      { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 20, price: 590, cost: 460 },
      { productId: 'PEN-001', name: 'ปากกาลูกลื่นเจล 0.5 มม. สีน้ำเงิน (แพ็ก 12 ด้าม)', qty: 15, price: 150, cost: 95 },
      { productId: 'PEN-002', name: 'ปากกาไวท์บอร์ด 4 สี หัวกลม (แพ็ก 10 กล่อง)', qty: 5, price: 650, cost: 420 }
    ]
  }
];

window.INITIAL_RETURNS = [
  {
    id: 'RET-2611-01',
    date: '2026-11-13',
    refDoc: 'DO-202611-003',
    customerName: 'โรงเรียนสาธิตวิทยาการ',
    productId: 'PAP-001',
    productName: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)',
    qty: 1,
    reason: 'มุมกล่องบุบจากการขนส่ง (สินค้าด้านในสมบูรณ์)',
    action: 'รับคืนเข้าสต็อกปกติ (+1 ลัง)',
    lossAmount: 0,
    recordedBy: 'พนักงานคลังสินค้า (Inventory)'
  },
  {
    id: 'RET-2611-02',
    date: '2026-11-14',
    refDoc: 'REC-202611-001',
    customerName: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
    productId: 'PEN-001',
    productName: 'ปากกาลูกลื่นเจล 0.5 มม. สีน้ำเงิน (แพ็ก 12 ด้าม)',
    qty: 2,
    reason: 'หมึกซึมจากความร้อนระหว่างจัดส่ง (ชำรุด)',
    action: 'ตัดเป็นสินค้าเสียหาย (Write-off ต้นทุน)',
    lossAmount: 190,
    recordedBy: 'พนักงานคลังสินค้า (Inventory)'
  }
];

window.INITIAL_STOCK_LOGS = [
  {
    id: 'IN-2611-01',
    kind: 'STOCK_IN',
    date: '2026-11-08',
    refNo: 'PO-SUP-8821',
    supplier: 'บจก. ดับเบิ้ลเอ ดิสทริบิวชั่น',
    productId: 'PAP-001',
    productName: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)',
    beforeStock: 35,
    delta: 30,
    afterStock: 65,
    oldCost: 455,
    newCost: 460,
    reason: 'รับสินค้าเข้าคลังรอบต้นเดือน (คำนวณต้นทุนเฉลี่ย)',
    recordedBy: 'คุณธนกร (ฝ่ายคลังสินค้า)'
  },
  {
    id: 'ADJ-2611-01',
    kind: 'ADJUST',
    date: '2026-11-11',
    refNo: 'COUNT-NOV-01',
    supplier: '-',
    productId: 'OFF-001',
    productName: 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ก 24 กล่องเล็ก)',
    beforeStock: 7,
    delta: -2,
    afterStock: 5,
    oldCost: 140,
    newCost: 140,
    reason: 'ตรวจนับสินค้าจริงประจำสัปดาห์ — พบกล่องชำรุดค้างชั้นวาง 2 แพ็ก',
    recordedBy: 'คุณธนกร (ฝ่ายคลังสินค้า)'
  }
];

window.INITIAL_AUDIT_LOGS = [
  {
    id: 'AUD-1001',
    timestamp: '2026-11-15 09:20:14',
    roleId: 'SALES',
    roleName: 'พนักงานขาย (Sales)',
    user: 'คุณนภัสสร (ฝ่ายขาย)',
    category: 'เอกสารธุรกิจ',
    action: 'สร้างใบเสนอราคา QT-202611-004',
    detail: 'ลูกค้า: โรงเรียนสาธิตวิทยาการ • รูปแบบ VAT: แยก VAT 7% • ยอดรวม ฿18,511.00'
  },
  {
    id: 'AUD-1002',
    timestamp: '2026-11-14 14:15:32',
    roleId: 'INVENTORY',
    roleName: 'พนักงานคลังสินค้า (Inventory)',
    user: 'คุณธนกร (ฝ่ายคลังสินค้า)',
    category: 'การส่ง/ชำระเงิน',
    action: 'บันทึกการแบ่งส่งสินค้า DO-202611-003',
    detail: 'ส่งรอบที่ 1 จำนวน 8 แพ็ก (ค้างส่ง 6 แพ็ก) • ตัดสต็อกเรียบร้อย'
  },
  {
    id: 'AUD-1003',
    timestamp: '2026-11-13 11:05:40',
    roleId: 'SALES',
    roleName: 'พนักงานขาย (Sales)',
    user: 'คุณนภัสสร (ฝ่ายขาย)',
    category: 'การส่ง/ชำระเงิน',
    action: 'บันทึกรับชำระเงินบางส่วน INV-202611-002',
    detail: 'รับชำระงวดที่ 1 จำนวน ฿6,105.00 (คงเหลือค้างชำระ ฿6,105.00)'
  },
  {
    id: 'AUD-1004',
    timestamp: '2026-11-11 16:40:09',
    roleId: 'INVENTORY',
    roleName: 'พนักงานคลังสินค้า (Inventory)',
    user: 'คุณธนกร (ฝ่ายคลังสินค้า)',
    category: 'ปรับยอดสต็อก',
    action: 'ปรับยอดตรวจนับจริง OFF-001 (-2 แพ็ก)',
    detail: 'ยอดในระบบ 7 → ตรวจนับจริง 5 แพ็ก • สาเหตุ: พบกล่องชำรุดค้างชั้นวาง'
  }
];


// ข้อมูลยอดขายย้อนหลังรายวัน & รายเดือน (สร้างอ้างอิงตามวันที่ปัจจุบันอัตโนมัติ เพื่อให้เปรียบเทียบ วันนี้/เมื่อวาน และ เดือนนี้/เดือนก่อน ได้จริง)
(function () {
  function fmtDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function offsetDay(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return fmtDate(d);
  }
  function offsetMonthDay(monthsDelta, dayOfMonth) {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + monthsDelta, dayOfMonth);
    return fmtDate(d);
  }
  function ymToken(iso) {
    return iso.slice(0, 7).replace('-', '');
  }

  const today = offsetDay(0);
  const yesterday = offsetDay(-1);
  const twoDaysAgo = offsetDay(-2);
  const fourDaysAgo = offsetDay(-4);

  const m1a = offsetMonthDay(-1, 8);
  const m1b = offsetMonthDay(-1, 19);
  const m2a = offsetMonthDay(-2, 12);
  const m3a = offsetMonthDay(-3, 7);
  const m3b = offsetMonthDay(-3, 21);
  const m4a = offsetMonthDay(-4, 15);

  window.HISTORICAL_SAMPLE_DOCUMENTS = [
    // วันนี้ (Today)
    {
      id: `REC-${ymToken(today)}-101`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-002',
      customerName: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
      date: today,
      dueDate: today,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'ชำระเต็มจำนวน (100%)',
      vatType: 'รวม VAT 7%',
      stockDeducted: true,
      deliveredPacks: 16,
      paidAmount: 9660,
      deliveryLogs: [{ date: today, qty: 16, note: 'จัดส่งครบวันนี้', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
      paymentLogs: [{ date: today, amount: 9660, method: 'โอนผ่านธนาคาร', note: 'ชำระครบแล้ว', by: 'คุณนภัสสร (ฝ่ายขาย)' }],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 12, price: 590, cost: 460 },
        { productId: 'PEN-002', name: 'ปากกาไวท์บอร์ด 4 สี หัวกลม (แพ็ก 10 กล่อง)', qty: 4, price: 650, cost: 420 }
      ]
    },
    // เมื่อวาน (Yesterday - ยอดสูงกว่าวันนี้เล็กน้อยเพื่อให้เห็นการเปรียบเทียบชัดเจน)
    {
      id: `REC-${ymToken(yesterday)}-102`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-001',
      customerName: 'โรงเรียนสาธิตวิทยาการ',
      date: yesterday,
      dueDate: yesterday,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'ชำระเต็มจำนวน (100%)',
      vatType: 'แยก VAT 7%',
      stockDeducted: true,
      deliveredPacks: 28,
      paidAmount: 13631.8,
      deliveryLogs: [{ date: yesterday, qty: 28, note: 'ส่งครบเรียบร้อย', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
      paymentLogs: [{ date: yesterday, amount: 13631.8, method: 'โอนผ่านธนาคาร', note: 'รับโอนครบ', by: 'คุณนภัสสร (ฝ่ายขาย)' }],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 14, price: 590, cost: 460 },
        { productId: 'FIL-001', name: 'แฟ้มสันกว้าง 3 นิ้ว ปกพีพี A4 (แพ็ก 6 แฟ้ม)', qty: 8, price: 420, cost: 280 },
        { productId: 'OFF-002', name: 'เทปกาวใสแกนใหญ่ 2 นิ้ว (แพ็ก 6 ม้วน)', qty: 6, price: 195, cost: 125 }
      ]
    },
    // 2 วันก่อน
    {
      id: `REC-${ymToken(twoDaysAgo)}-103`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-003',
      customerName: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
      date: twoDaysAgo,
      dueDate: twoDaysAgo,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'เงินสด / 7 วัน',
      vatType: 'ไม่มี VAT',
      stockDeducted: true,
      deliveredPacks: 26,
      paidAmount: 6500,
      deliveryLogs: [{ date: twoDaysAgo, qty: 26, note: 'รับของหน้าร้าน', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
      paymentLogs: [{ date: twoDaysAgo, amount: 6500, method: 'เงินสด', note: 'ชำระเงินสด', by: 'คุณนภัสสร (ฝ่ายขาย)' }],
      items: [
        { productId: 'PEN-001', name: 'ปากกาลูกลื่นเจล 0.5 มม. สีน้ำเงิน (แพ็ก 12 ด้าม)', qty: 18, price: 150, cost: 95 },
        { productId: 'PAP-002', name: 'สมุดปกอ่อนเส้นบรรทัด 80 แผ่น (แพ็ก 24 เล่ม)', qty: 8, price: 480, cost: 310 }
      ]
    },
    // 4 วันก่อน
    {
      id: `INV-${ymToken(fourDaysAgo)}-104`,
      type: 'INV',
      typeName: 'ใบแจ้งหนี้ / ใบวางบิล',
      customerId: 'CUS-002',
      customerName: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
      date: fourDaysAgo,
      dueDate: offsetDay(11),
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'เครดิต 15 วัน',
      vatType: 'รวม VAT 7%',
      stockDeducted: true,
      deliveredPacks: 15,
      paidAmount: 5250,
      deliveryLogs: [{ date: fourDaysAgo, qty: 15, note: 'จัดส่งแล้ว', by: 'คุณธนกร (ฝ่ายคลังสินค้า)' }],
      paymentLogs: [{ date: fourDaysAgo, amount: 5250, method: 'โอนผ่านธนาคาร', note: 'ชำระแล้ว', by: 'คุณนภัสสร (ฝ่ายขาย)' }],
      items: [
        { productId: 'FIL-001', name: 'แฟ้มสันกว้าง 3 นิ้ว ปกพีพี A4 (แพ็ก 6 แฟ้ม)', qty: 10, price: 420, cost: 280 },
        { productId: 'OFF-001', name: 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ก 24 กล่องเล็ก)', qty: 5, price: 220, cost: 140 }
      ]
    },
    // เดือนก่อน (-1 เดือน) - ยอดสูง (เปิดเทอม/ซื้อประจำไตรมาส)
    {
      id: `REC-${ymToken(m1a)}-201`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-001',
      customerName: 'โรงเรียนสาธิตวิทยาการ',
      date: m1a,
      dueDate: m1a,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'ชำระเต็มจำนวน (100%)',
      vatType: 'แยก VAT 7%',
      stockDeducted: true,
      deliveredPacks: 65,
      paidAmount: 36326.5,
      deliveryLogs: [],
      paymentLogs: [],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 40, price: 590, cost: 460 },
        { productId: 'PEN-002', name: 'ปากกาไวท์บอร์ด 4 สี หัวกลม (แพ็ก 10 กล่อง)', qty: 10, price: 650, cost: 420 },
        { productId: 'PAP-002', name: 'สมุดปกอ่อนเส้นบรรทัด 80 แผ่น (แพ็ก 24 เล่ม)', qty: 15, price: 480, cost: 310 }
      ]
    },
    {
      id: `REC-${ymToken(m1b)}-202`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-002',
      customerName: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
      date: m1b,
      dueDate: m1b,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'ชำระเต็มจำนวน (100%)',
      vatType: 'รวม VAT 7%',
      stockDeducted: true,
      deliveredPacks: 42,
      paidAmount: 20590,
      deliveryLogs: [],
      paymentLogs: [],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 22, price: 590, cost: 460 },
        { productId: 'FIL-001', name: 'แฟ้มสันกว้าง 3 นิ้ว ปกพีพี A4 (แพ็ก 6 แฟ้ม)', qty: 15, price: 420, cost: 280 },
        { productId: 'OFF-001', name: 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ก 24 กล่องเล็ก)', qty: 5, price: 220, cost: 140 }
      ]
    },
    // 2 เดือนก่อน (-2 เดือน) - เดือนที่ยอดตกชัดเจน (เพื่อให้ผู้บริหารเห็นสัญญาณยอดตก!)
    {
      id: `REC-${ymToken(m2a)}-301`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-003',
      customerName: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
      date: m2a,
      dueDate: m2a,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'เงินสด / 7 วัน',
      vatType: 'ไม่มี VAT',
      stockDeducted: true,
      deliveredPacks: 45,
      paidAmount: 19275,
      deliveryLogs: [],
      paymentLogs: [],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 20, price: 590, cost: 460 },
        { productId: 'PEN-001', name: 'ปากกาลูกลื่นเจล 0.5 มม. สีน้ำเงิน (แพ็ก 12 ด้าม)', qty: 15, price: 150, cost: 95 },
        { productId: 'PAP-002', name: 'สมุดปกอ่อนเส้นบรรทัด 80 แผ่น (แพ็ก 24 เล่ม)', qty: 10, price: 480, cost: 310 }
      ]
    },
    // 3 เดือนก่อน (-3 เดือน) - ยอดดี
    {
      id: `REC-${ymToken(m3a)}-401`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-001',
      customerName: 'โรงเรียนสาธิตวิทยาการ',
      date: m3a,
      dueDate: m3a,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'ชำระเต็มจำนวน (100%)',
      vatType: 'แยก VAT 7%',
      stockDeducted: true,
      deliveredPacks: 55,
      paidAmount: 29960,
      deliveryLogs: [],
      paymentLogs: [],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 30, price: 590, cost: 460 },
        { productId: 'FIL-001', name: 'แฟ้มสันกว้าง 3 นิ้ว ปกพีพี A4 (แพ็ก 6 แฟ้ม)', qty: 15, price: 420, cost: 280 },
        { productId: 'PEN-002', name: 'ปากกาไวท์บอร์ด 4 สี หัวกลม (แพ็ก 10 กล่อง)', qty: 6, price: 650, cost: 420 }
      ]
    },
    {
      id: `REC-${ymToken(m3b)}-402`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-002',
      customerName: 'บริษัท สยามออฟฟิศ ซัพพลาย จำกัด',
      date: m3b,
      dueDate: m3b,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'ชำระเต็มจำนวน (100%)',
      vatType: 'รวม VAT 7%',
      stockDeducted: true,
      deliveredPacks: 32,
      paidAmount: 14790,
      deliveryLogs: [],
      paymentLogs: [],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 18, price: 590, cost: 460 },
        { productId: 'OFF-002', name: 'เทปกาวใสแกนใหญ่ 2 นิ้ว (แพ็ก 6 ม้วน)', qty: 14, price: 195, cost: 125 }
      ]
    },
    // 4 เดือนก่อน (-4 เดือน)
    {
      id: `REC-${ymToken(m4a)}-501`,
      type: 'REC',
      typeName: 'ใบเสร็จรับเงิน / ใบกำกับภาษี',
      customerId: 'CUS-003',
      customerName: 'ร้านสมใจเครื่องเขียน (สาขารังสิต)',
      date: m4a,
      dueDate: m4a,
      status: 'ชำระเงินครบถ้วน',
      deliveryMode: 'ส่งครบครั้งเดียว (1/1)',
      paymentMode: 'เงินสด / 7 วัน',
      vatType: 'ไม่มี VAT',
      stockDeducted: true,
      deliveredPacks: 58,
      paidAmount: 27990,
      deliveryLogs: [],
      paymentLogs: [],
      items: [
        { productId: 'PAP-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ก 5 รีม)', qty: 32, price: 590, cost: 460 },
        { productId: 'PAP-002', name: 'สมุดปกอ่อนเส้นบรรทัด 80 แผ่น (แพ็ก 24 เล่ม)', qty: 16, price: 480, cost: 310 },
        { productId: 'OFF-001', name: 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ก 24 กล่องเล็ก)', qty: 10, price: 220, cost: 140 }
      ]
    }
  ];

  window.INITIAL_DOCUMENTS = [...window.INITIAL_DOCUMENTS, ...window.HISTORICAL_SAMPLE_DOCUMENTS];
})();
