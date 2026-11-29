# เอกสารสรุปข้อมูลระบบสำหรับจัดทำรายงานโครงการ
## ระบบบัญชาคลัง (BanchaKlang) — ระบบจัดการสต็อกและเอกสารธุรกิจเครื่องเขียน
*(Stationery Inventory & Document System)*

---

## 1. ข้อมูลทั่วไปของโครงการ (Project Overview)

- **ชื่อระบบ:** ระบบบัญชาคลัง (BanchaKlang)
- **ชื่อเต็มโครงการ:** โครงการพัฒนาระบบจัดการสต็อกและเอกสารธุรกิจเครื่องเขียน (Stationery Inventory & Document System)
- **ผู้จัดการโครงการ (PM):** นางสาวถลัชนันท์ กิตติวงศ์สันติ
- **ระยะเวลาโครงการ:** 6 สัปดาห์ (Agile Phase Delivery)
- **รูปแบบแอปพลิเคชัน:** Single-Page Web Application (SPA) ทำงานฝั่ง Client (ไม่ต้องติดตั้ง Server หรือ Build Tools)

### 1.1 วัตถุประสงค์ของระบบ
1. ลดข้อผิดพลาดจากการจัดทำเอกสารขายและใบส่งของด้วยมือ โดยเชื่อมโยงขั้นตอนตั้งแต่ความต้องการลูกค้าจนถึงใบเสร็จรับเงิน (`Requirement` → `QT` → `INV` → `DO` / `REC`)
2. ควบคุมสต็อกสินค้าเครื่องเขียนแบบ **แพ็ก / กล่อง / ลัง** ให้ตัดสต็อกและคืนสต็อกอัตโนมัติตามสถานะเอกสาร พร้อมแจ้งเตือนเมื่อสต็อกต่ำกว่าเกณฑ์
3. แบ่งแยกสิทธิ์การทำงานชัดเจนตามบทบาทหน้าที่ (**Role-Based Access Control**) ระหว่างผู้บริหาร ฝ่ายขาย และฝ่ายคลังสินค้า
4. ช่วยผู้บริหารติดตามยอดขาย ต้นทุนสินค้า ค่าเสียหายจากสินค้าชำรุด และกำไรสุทธิ (P&L) แบบเรียลไทม์ทั้งรายวันและรายเดือน

### 1.2 ขอบเขตของระบบ (Scope)
- **ขอบเขตที่รองรับ (In-Scope):**
  - ระบบสลับ/จัดการสิทธิ์ผู้ใช้งาน 3 บทบาท (`OWNER`, `SALES`, `INVENTORY`)
  - Dashboard ภาพรวมเฉพาะบทบาท (Role-based Dashboard)
  - ระบบลูกค้าและการติดตามความต้องการ 4 ขั้นตอน (CRM & Requirement Tracking)
  - ระบบออกเอกสารธุรกิจ 4 ประเภท (`QT`, `INV`, `DO`, `REC`) รองรับ VAT 3 รูปแบบ, แบ่งส่ง, แบ่งชำระ, คืนสต็อกอัตโนมัติ, พิมพ์ A4 และส่งออก PDF
  - ระบบจัดการสต็อกแบบแพ็ก (รับเข้า, ตรวจนับ/ปรับยอด, แจ้งเตือนขั้นต่ำ, สินค้าตีกลับ/ชำรุด)
  - ระบบรายงานยอดขาย-กำไรรายวัน/รายเดือน, Audit Logs และสำรอง/กู้คืนฐานข้อมูล (`.json` / `.csv`)
- **ขอบเขตที่อยู่นอกโครงการ (Out-of-Scope):**
  - ไม่รองรับการตัดสต็อกย่อยรายชิ้น (จัดการเฉพาะหน่วย แพ็ก / กล่อง / ลัง ตามรหัสสินค้า)
  - ไม่เชื่อมต่อระบบชำระเงินออนไลน์ (Payment Gateway) หรือฐานข้อมูล Cloud ภายนอก (ใช้ `localStorage` + Backup JSON)

---

## 2. สถาปัตยกรรมระบบและเทคโนโลยีที่ใช้ (System Architecture & Tech Stack)

| องค์ประกอบ | เทคโนโลยี / เครื่องมือ | บทบาทการใช้งาน |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18 (CDN) + Babel Standalone | พัฒนา UI แบบ Component และจัดการ State แบบเรียลไทม์ |
| **Styling & Layout** | Tailwind CSS v3 (CDN) + `css/style.css` | ออกแบบหน้าจอ Responsive และตั้งค่า `@media print` สำหรับกระดาษ A4 |
| **Typography** | IBM Plex Sans Thai (Google Fonts) | ฟอนต์ภาษาไทยสำหรับหน้าจอและเอกสารธุรกิจ |
| **PDF Generation** | `html2pdf.js` v0.10.1 | ส่งออกเอกสารพรีวิว A4 เป็นไฟล์ PDF |
| **Data Persistence** | Browser `localStorage` (`banchaklang_stationery_react_db_v4`) | จัดเก็บข้อมูลถาวรบนเบราว์เซอร์ รองรับ Migration จากเวอร์ชันเก่า (`v2`, `v3`) |
| **Data Export / Backup** | JSON File Download/Upload & CSV (UTF-8 BOM) | สำรอง-กู้คืนฐานข้อมูลทั้งระบบ และส่งออกรายงาน/Audit Log เปิดใน Excel ได้ไม่เพี้ยนภาษาไทย |

### โครงสร้างไฟล์หลักของโปรเจกต์
```text
BANCHAKLANG/
├── index.html                  # หน้าเว็บหลักและแอปพลิเคชัน React ทั้งหมด (App + A4DocumentPreviewModal)
├── css/
│   └── style.css               # สไตล์เสริม, Animation และกฎการพิมพ์เอกสาร A4 (@page, @media print)
├── js/
│   ├── mockData.js             # ข้อมูลจำลองเริ่มต้น (บริษัท, เลขรัน, สินค้า, ลูกค้า, เอกสาร, ยอดขายย้อนหลัง)
│   └── helpers.js              # ฟังก์ชันคำนวณ VAT, P&L, สถิติ 7 วัน/6 เดือน, แปลงบาทเป็นตัวอักษร, Export CSV
├── .gitignore                  # กำหนดไฟล์ที่ยกเว้นจาก Git
├── README.md                   # คู่มือการติดตั้งและภาพรวมโปรเจกต์
└── PROJECT_REPORT_SUMMARY.md   # เอกสารสรุปข้อมูลสำหรับจัดทำรายงานฉบับนี้
```

---

## 3. บทบาทและสิทธิ์ผู้ใช้งาน (Role-Based Access Control - RBAC)

| บทบาท | ผู้ใช้งานตัวอย่าง | แท็บเมนูที่เข้าถึงได้ | สิทธิ์และขอบเขตการทำงาน |
| :--- | :--- | :--- | :--- |
| **เจ้าของร้าน / ผู้บริหาร** (`OWNER`) | คุณถลัชนันท์ (ผู้บริหาร) | `dashboard`, `documents`, `inventory`, `customers`, `report-daily`, `report-monthly`, `settings` | **โหมดดูอย่างเดียว (Read-Only):** ดู Dashboard ภาพรวม, วิเคราะห์รายงานยอดขาย-กำไรรายวัน/รายเดือน (P&L), ตรวจดูเอกสาร/พรีวิว A4, คลังสินค้า, ลูกค้า, Audit Logs และการตั้งค่า (ไม่สามารถแก้ไขหรือออกเอกสาร) |
| **พนักงานขาย** (`SALES`) | คุณนภัสสร (ฝ่ายขาย) | `dashboard`, `documents`, `customers`, `inventory` | จัดการข้อมูลลูกค้าและรูปแบบ VAT ประจำ, บันทึกความต้องการลูกค้า, ออก `QT` → ยืนยัน `INV` → เลือกส่งของก่อนหรือออก `REC` ก่อน, บันทึกรับชำระเงิน, ยกเลิกเอกสาร และดูสต็อกคงเหลือเพื่ออ้างอิง (แก้ไขสต็อกและออก `DO` ไม่ได้) |
| **พนักงานคลังสินค้า** (`INVENTORY`) | คุณธนกร (ฝ่ายคลังสินค้า) | `dashboard`, `inventory`, `documents` | รับงานจาก `INV` หรือ `REC` เพื่อออกใบส่งของ (`DO`) และตัดสต็อก (ส่งครบ/แบ่งส่ง), รับสินค้าเข้าคลัง, ตรวจนับ/ปรับยอด, เพิ่ม-แก้ไขสินค้า, ตั้งจุดแจ้งเตือนขั้นต่ำ และจัดการสินค้าตีกลับ/ชำรุด (ออก `QT`/`INV`/`REC` ไม่ได้) |

---

## 4. รายละเอียดหน้าจอและฟังก์ชันหลักของระบบ (Modules & Features)

### 4.1 Dashboard เฉพาะบทบาท (Role-Specific Dashboard)
- **Owner Dashboard:** สรุปยอดขายสุทธิ, ต้นทุนขาย (COGS), กำไรสุทธิ (หักของเสีย), มูลค่าสต็อกคงเหลือ, แนวโน้มยอดขายเทียบช่วงก่อน, สินค้าใกล้หมด และ Document Pipeline
- **Sales Dashboard:** สรุปรายการความต้องการลูกค้าที่ต้องติดตาม, เอกสารรอปิดการขาย (`QT`/`INV`), ยอดค้างชำระ และสถานะใบเสนอราคา
- **Inventory Dashboard:** สรุปรายการรอจัดส่งสินค้า (`DO`), สินค้าสต็อกต่ำกว่าเกณฑ์ (Low Stock Alert) และความเคลื่อนไหวคลังสินค้าล่าสุด

### 4.2 ระบบจัดการลูกค้าและติดตามความต้องการ (`customers`)
- บันทึกข้อมูลลูกค้า (รหัสลูกค้าสร้างอัตโนมัติ `CUS-XXX`, ประเภทลูกค้า, ผู้ติดต่อ, เบอร์โทร, เลขประจำตัวผู้เสียภาษี, เครดิตเทอม, ที่อยู่ และรูปแบบ VAT ประจำ)
- ระบบติดตามความต้องการ (Requirement Tracking) แบ่งเป็น **4 ขั้นตอน**:
  1. `รับเรื่องแล้ว`
  2. `กำลังทำใบเสนอราคา`
  3. `รอลูกค้าอนุมัติ`
  4. `ปิดการขาย`
- สามารถกดปุ่มสร้าง **ใบเสนอราคา (`QT`)** จากรายการความต้องการได้ทันทีพร้อมเชื่อมโยงเลขที่เอกสาร (`linkedDoc`)

### 4.3 ระบบออกเอกสารธุรกิจครบวงจร 4 ประเภท (`documents`)
- **ประเภทเอกสาร:**
  1. `QT` — ใบเสนอราคา (Quotation) *(ฝ่ายขาย)*
  2. `INV` — ใบแจ้งหนี้ / ใบวางบิล (Invoice / Billing Note) *(ฝ่ายขาย)*
  3. `DO` — ใบส่งของ / ใบรับสินค้า (Delivery Order) *(ฝ่ายคลังสินค้า)*
  4. `REC` — ใบเสร็จรับเงิน / ใบกำกับภาษี (Receipt / Tax Invoice) *(ฝ่ายขาย)*
- **Workflow 2 เส้นทางหลังยืนยันใบแจ้งหนี้ (`INV`):**
  - **เส้นทางที่ 1 (`DO → REC`):** ส่งมอบสินค้าก่อน (คลังสินค้าออก `DO` และตัดสต็อก) แล้วฝ่ายขายรับชำระเงินและออก `REC`
  - **เส้นทางที่ 2 (`REC → DO`):** ลูกค้าชำระเงินก่อน (ฝ่ายขายออก `REC`) แล้วส่งต่องานให้คลังสินค้าออก `DO` และตัดสต็อก
- **ความสามารถเพิ่มเติม:**
  - รองรับการ **แบ่งส่งสินค้า (Partial Delivery)** พร้อมบันทึก `deliveryLogs` และแถบเปอร์เซ็นต์การจัดส่ง
  - รองรับการ **แบ่งชำระเงิน (Partial Payment)** พร้อมบันทึก `paymentLogs` และยอดค้างชำระคงเหลือ
  - **คืนสต็อกอัตโนมัติ (Auto Stock Restore)** ทันทีเมื่อยกเลิกเอกสารที่มีการตัดสต็อกไปแล้ว
  - **พรีวิวเอกสารขนาด A4 (`A4DocumentPreviewModal`):** แสดงหัวเอกสารบริษัท โลโก้ ตารางรายการ ภาษีมูลค่าเพิ่ม ยอดเงินเป็นตัวอักษรภาษาไทย ช่องลงนาม (แก้ไขผู้ลงนามได้) ข้อมูลโอนเงิน/PromptPay พร้อมปุ่ม **สั่งพิมพ์ (Print)** และ **Export PDF**

### 4.4 ระบบจัดการคลังสินค้าและสินค้าตีกลับ (`inventory`)
- แสดงรายการสินค้าเป็นหน่วยแพ็ก/กล่อง/ลัง พร้อมต้นทุนต่อแพ็ก ราคาขายต่อแพ็ก ตำแหน่งจัดเก็บ และสถานะแจ้งเตือนสต็อกต่ำ (`stock <= minStock`)
- **รับสินค้าเข้าคลัง (`STOCK_IN`):** บันทึกเลขที่ใบสั่งซื้อ (`refNo`), ผู้จำหน่าย (`supplier`) และคำนวณต้นทุนเฉลี่ยใหม่ พร้อมบันทึกประวัติใน `stock_logs`
- **ตรวจนับและปรับยอด (`ADJUST`):** บันทึกยอดก่อน-หลังปรับและสาเหตุ
- **จัดการสินค้าตีกลับ/ชำรุด (`returns`):** อ้างอิงเลขที่เอกสารและรหัสสินค้า เลือกได้ 2 แบบ:
  1. รับคืนเข้าสต็อกปกติ (`+สต็อกอัตโนมัติ`, `lossAmount = 0`)
  2. ตัดเป็นสินค้าชำรุดเสียหาย (`Write-off ต้นทุน` นำไปหักในงบกำไร-ขาดทุน)

### 4.5 ระบบรายงานเชิงวิเคราะห์รายวันและรายเดือน (`report-daily`, `report-monthly`)
- **รายงานรายวัน:** เปรียบเทียบ **วันนี้ vs เมื่อวาน** (% เปลี่ยนแปลง), กราฟและตารางย้อนหลัง **7 วัน** และตารางสรุปทุกวันที่มีการออกบิล
- **รายงานรายเดือน:** เปรียบเทียบ **เดือนนี้ vs เดือนก่อน**, สรุปย้อนหลัง **6 เดือน**, วิเคราะห์ **เดือนที่ยอดขายดีที่สุด (Best Month)**, **เดือนที่ยอดต่ำสุด (Worst Month)** และแจ้งเตือน **เดือนที่ยอดตก (Dipped Months)**
- รองรับ **Export CSV** (UTF-8 BOM) สำหรับเปิดวิเคราะห์ต่อใน Microsoft Excel

### 4.6 การตั้งค่าและประวัติการใช้งาน (`settings`)
- ตั้งค่าข้อมูลบริษัท/ร้านค้า, โลโก้, ข้อมูลบัญชีธนาคาร/PromptPay, ผู้มีอำนาจลงนาม และหมายเหตุท้ายเอกสาร
- ตั้งค่ารูปแบบเลขรันเอกสารอัตโนมัติ (`Prefix`, รูปแบบวันที่ `YYYYMM`/`YYMM`/`YYYY`/`NONE`, ตัวคั่น, จำนวนหลัก และเลขรันถัดไป)
- สำรองฐานข้อมูล (Export `.json`), กู้คืนฐานข้อมูล (Import `.json`), รีเซ็ตข้อมูลเริ่มต้น และดู/ส่งออก **Audit Logs** (`.csv`)

---

## 5. สูตรการคำนวณและกฎทางธุรกิจ (Business Rules & Formulas)

อ้างอิงจากฟังก์ชันจริงใน `js/helpers.js`:

1. **ยอดรวมก่อนคำนวณภาษี (`subTotal`) และต้นทุนรวม (`totalCost`):**
   - `subTotal = Σ (qty × price)`
   - `totalCost = Σ (qty × cost)`

2. **การคำนวณภาษีมูลค่าเพิ่ม (`VAT 7%`) 3 รูปแบบ:**
   - **แยก VAT 7%:**
     - `vat = subTotal × 0.07`
     - `grandTotal = subTotal + vat`
     - `netRevenue = subTotal`
   - **รวม VAT 7%:**
     - `vat = subTotal - (subTotal / 1.07)`
     - `grandTotal = subTotal`
     - `netRevenue = subTotal / 1.07`
   - **ไม่มี VAT:**
     - `vat = 0`
     - `grandTotal = subTotal`
     - `netRevenue = subTotal`

3. **งบกำไร-ขาดทุน (Profit & Loss) ประจำช่วงเวลา:**
   - นับเฉพาะเอกสารที่ออกบิลแล้ว (`isBilledDoc`) และไม่ถูกยกเลิก
   - `Gross Profit (กำไรขั้นต้น) = Σ netRevenue - Σ totalCost`
   - `Damaged Loss (มูลค่าของเสีย) = Σ lossAmount` (จาก `returns`)
   - `Net Profit (กำไรสุทธิ) = Gross Profit - Damaged Loss`

4. **อัตราการเปลี่ยนแปลงเทียบช่วงก่อน (`calcChangePct`):**
   - `Change (%) = ((current - previous) / previous) × 100` *(กรณี `previous = 0` และ `current > 0` กำหนดเป็น `+100%`)*

5. **ความคืบหน้าการจัดส่งและการชำระเงิน (`calcDocTracking`):**
   - `deliveryPct = Math.round((deliveredPacks / totalPacks) × 100)`
   - `paymentPct = Math.round((paidAmount / grandTotal) × 100)`

---

## 6. การออกแบบฐานข้อมูล (Database Design)

### 6.1 สูตร Relational Schema (11 ตาราง)
1. **roles** (**`id`** `[PK]`, `name`, `user_name`, `badge`)
2. **customers** (**`id`** `[PK]`, `name`, `type`, `contact_name`, `phone`, `tax_id`, `credit_term`, `default_vat`, `address`, `total_purchase`)
3. **products** (**`id`** `[PK]`, `name`, `category`, `unit`, `cost_price`, `selling_price`, `stock`, `min_stock`, `location`)
4. **documents** (**`id`** `[PK]`, `type`, *`customer_id`* `[FK]`, `doc_date`, `due_date`, `status`, `delivery_mode`, `payment_mode`, `vat_type`, `stock_deducted`, `delivered_packs`, `paid_amount`)
5. **requirements** (**`id`** `[PK]`, *`customer_id`* `[FK]`, *`linked_doc_id`* `[FK]`, `title`, `requested_items`, `estimated_budget`, `due_date`, `stage`, `assigned_to`, `note`)
6. **document_items** (**`id`** `[PK]`, *`document_id`* `[FK]`, *`product_id`* `[FK]`, `qty`, `price`, `cost`)
7. **delivery_logs** (**`id`** `[PK]`, *`document_id`* `[FK]`, `delivery_date`, `qty`, `note`, `recorded_by`)
8. **payment_logs** (**`id`** `[PK]`, *`document_id`* `[FK]`, `payment_date`, `amount`, `method`, `note`, `recorded_by`)
9. **returns** (**`id`** `[PK]`, *`ref_doc_id`* `[FK]`, *`product_id`* `[FK]`, `return_date`, `qty`, `reason`, `action`, `loss_amount`, `recorded_by`)
10. **stock_logs** (**`id`** `[PK]`, *`product_id`* `[FK]`, `kind`, `log_date`, `ref_no`, `supplier`, `before_stock`, `delta`, `after_stock`, `old_cost`, `new_cost`, `reason`, `recorded_by`)
11. **audit_logs** (**`id`** `[PK]`, `timestamp`, *`role_id`* `[FK]`, `user_name`, `category`, `action`, `detail`)

### 6.2 ตารางสรุปความสัมพันธ์ (Foreign Key & Cardinality ทั้ง 11 เส้น)

| ตารางฝั่ง Many (`N`) | คอลัมน์ FK | ความสัมพันธ์ | ตารางฝั่ง One (`1`) | คอลัมน์ PK |
| :--- | :--- | :---: | :--- | :--- |
| `requirements` | `customer_id` | **N : 1** | `customers` | `id` |
| `requirements` | `linked_doc_id` | **N : 0..1** | `documents` | `id` |
| `documents` | `customer_id` | **N : 1** | `customers` | `id` |
| `document_items` | `document_id` | **N : 1** | `documents` | `id` |
| `document_items` | `product_id` | **N : 1** | `products` | `id` |
| `delivery_logs` | `document_id` | **N : 1** | `documents` | `id` |
| `payment_logs` | `document_id` | **N : 1** | `documents` | `id` |
| `returns` | `ref_doc_id` | **N : 1** | `documents` | `id` |
| `returns` | `product_id` | **N : 1** | `products` | `id` |
| `stock_logs` | `product_id` | **N : 1** | `products` | `id` |
| `audit_logs` | `role_id` | **N : 1** | `roles` | `id` |

### 6.3 โค้ด DBML (สำหรับ [dbdiagram.io](https://dbdiagram.io/))
```dbml
Table roles {
  id varchar [pk, note: 'OWNER, SALES, INVENTORY']
  name varchar
  user_name varchar
  badge varchar
}

Table customers {
  id varchar [pk]
  name varchar [not null]
  type varchar
  contact_name varchar
  phone varchar
  tax_id varchar
  credit_term varchar
  default_vat varchar
  address text
  total_purchase decimal
}

Table requirements {
  id varchar [pk]
  customer_id varchar [not null, ref: > customers.id]
  linked_doc_id varchar [ref: > documents.id]
  title varchar [not null]
  requested_items text
  estimated_budget decimal
  due_date date
  stage varchar
  assigned_to varchar
  note text
}

Table products {
  id varchar [pk]
  name varchar [not null]
  category varchar
  unit varchar
  cost_price decimal
  selling_price decimal
  stock int
  min_stock int
  location varchar
}

Table documents {
  id varchar [pk]
  type varchar [note: 'QT, INV, DO, REC']
  customer_id varchar [not null, ref: > customers.id]
  doc_date date
  due_date date
  status varchar
  delivery_mode varchar
  payment_mode varchar
  vat_type varchar
  stock_deducted boolean
  delivered_packs int
  paid_amount decimal
}

Table document_items {
  id int [pk, increment]
  document_id varchar [not null, ref: > documents.id]
  product_id varchar [not null, ref: > products.id]
  qty int
  price decimal
  cost decimal
}

Table delivery_logs {
  id int [pk, increment]
  document_id varchar [not null, ref: > documents.id]
  delivery_date date
  qty int
  note text
  recorded_by varchar
}

Table payment_logs {
  id int [pk, increment]
  document_id varchar [not null, ref: > documents.id]
  payment_date date
  amount decimal
  method varchar
  note text
  recorded_by varchar
}

Table returns {
  id varchar [pk]
  ref_doc_id varchar [not null, ref: > documents.id]
  product_id varchar [not null, ref: > products.id]
  return_date date
  qty int
  reason text
  action varchar
  loss_amount decimal
  recorded_by varchar
}

Table stock_logs {
  id varchar [pk]
  product_id varchar [not null, ref: > products.id]
  kind varchar [note: 'STOCK_IN, ADJUST']
  log_date date
  ref_no varchar
  supplier varchar
  before_stock int
  delta int
  after_stock int
  old_cost decimal
  new_cost decimal
  reason text
  recorded_by varchar
}

Table audit_logs {
  id varchar [pk]
  timestamp datetime
  role_id varchar [not null, ref: > roles.id]
  user_name varchar
  category varchar
  action varchar
  detail text
}
```

---

## 7. แผนภาพออกแบบระบบ (System Diagrams — PlantUML ภาษาไทย)

นำไปสร้างรูปภาพได้ที่ [plantuml.com/plantuml](https://www.plantuml.com/plantuml/)

### 7.1 ER Diagram (PlantUML ภาษาไทย)
```plantuml
@startuml
hide circle
skinparam linetype ortho

entity "บทบาทผู้ใช้งาน" as roles {
  *รหัสบทบาท : varchar <<PK>>
  --
  ชื่อบทบาท : varchar
  ชื่อผู้ใช้งาน : varchar
  ป้ายตำแหน่ง : varchar
}

entity "ข้อมูลลูกค้า" as customers {
  *รหัสลูกค้า : varchar <<PK>>
  --
  *ชื่อลูกค้า : varchar
  ประเภทลูกค้า : varchar
  ชื่อผู้ติดต่อ : varchar
  เบอร์โทรศัพท์ : varchar
  เลขประจำตัวผู้เสียภาษี : varchar
  เงื่อนไขเครดิต : varchar
  รูปแบบ VAT ประจำ : varchar
  ที่อยู่ : text
  ยอดซื้อสะสม : decimal
}

entity "ความต้องการลูกค้า" as requirements {
  *รหัสความต้องการ : varchar <<PK>>
  --
  *รหัสลูกค้า : varchar <<FK>>
  รหัสเอกสารที่เชื่อมโยง : varchar <<FK>>
  *หัวข้อความต้องการ : varchar
  รายการสินค้าที่ขอ : text
  งบประมาณโดยประมาณ : decimal
  วันที่ต้องการ : date
  สถานะการติดตาม : varchar
  ผู้รับผิดชอบ : varchar
  หมายเหตุ : text
}

entity "สินค้าในคลัง" as products {
  *รหัสสินค้า : varchar <<PK>>
  --
  *ชื่อสินค้า : varchar
  หมวดหมู่สินค้า : varchar
  หน่วยบรรจุ : varchar
  ราคาต้นทุนต่อหน่วย : decimal
  ราคาขายต่อหน่วย : decimal
  จำนวนคงเหลือ : int
  จุดแจ้งเตือนสต็อกขั้นต่ำ : int
  ตำแหน่งจัดเก็บ : varchar
}

entity "เอกสารธุรกิจ" as documents {
  *เลขที่เอกสาร : varchar <<PK>>
  --
  ประเภทเอกสาร : varchar
  *รหัสลูกค้า : varchar <<FK>>
  วันที่ออกเอกสาร : date
  วันที่ครบกำหนด : date
  สถานะเอกสาร : varchar
  รูปแบบการจัดส่ง : varchar
  รูปแบบการชำระเงิน : varchar
  ประเภทภาษีมูลค่าเพิ่ม : varchar
  สถานะตัดสต็อก : boolean
  จำนวนที่จัดส่งแล้ว : int
  ยอดเงินที่ชำระแล้ว : decimal
}

entity "รายการสินค้าในเอกสาร" as document_items {
  *รหัสรายการ : int <<PK>>
  --
  *เลขที่เอกสาร : varchar <<FK>>
  *รหัสสินค้า : varchar <<FK>>
  จำนวน : int
  ราคาขายต่อหน่วย : decimal
  ราคาต้นทุนต่อหน่วย : decimal
}

entity "ประวัติการจัดส่งสินค้า" as delivery_logs {
  *รหัสประวัติจัดส่ง : int <<PK>>
  --
  *เลขที่เอกสาร : varchar <<FK>>
  วันที่จัดส่ง : date
  จำนวนที่ส่ง : int
  หมายเหตุ : text
  ผู้บันทึก : varchar
}

entity "ประวัติการชำระเงิน" as payment_logs {
  *รหัสประวัติชำระเงิน : int <<PK>>
  --
  *เลขที่เอกสาร : varchar <<FK>>
  วันที่ชำระเงิน : date
  จำนวนเงินที่ชำระ : decimal
  ช่องทางการชำระ : varchar
  หมายเหตุ : text
  ผู้บันทึก : varchar
}

entity "สินค้าตีกลับและชำรุด" as returns {
  *รหัสใบรับคืน : varchar <<PK>>
  --
  *เลขที่เอกสารอ้างอิง : varchar <<FK>>
  *รหัสสินค้า : varchar <<FK>>
  วันที่รับคืน : date
  จำนวนที่คืน : int
  สาเหตุการคืน : text
  การจัดการสต็อก : varchar
  มูลค่าความเสียหาย : decimal
  ผู้บันทึก : varchar
}

entity "ประวัติการเคลื่อนไหวสต็อก" as stock_logs {
  *รหัสประวัติสต็อก : varchar <<PK>>
  --
  *รหัสสินค้า : varchar <<FK>>
  ประเภทรายการ : varchar
  วันที่ทำรายการ : date
  เลขที่เอกสารอ้างอิง : varchar
  ชื่อผู้จำหน่าย : varchar
  ยอดก่อนปรับ : int
  จำนวนที่เปลี่ยนแปลง : int
  ยอดหลังปรับ : int
  ต้นทุนเดิม : decimal
  ต้นทุนใหม่ : decimal
  เหตุผล : text
  ผู้บันทึก : varchar
}

entity "ประวัติการใช้งานระบบ" as audit_logs {
  *รหัสประวัติการใช้งาน : varchar <<PK>>
  --
  วันและเวลา : datetime
  *รหัสบทบาท : varchar <<FK>>
  ชื่อผู้ใช้งาน : varchar
  หมวดหมู่ : varchar
  การกระทำ : varchar
  รายละเอียด : text
}

customers ||--o{ requirements : "แจ้งความต้องการ"
documents |o--o{ requirements : "เชื่อมโยงเอกสาร"
customers ||--o{ documents : "เป็นเจ้าของ"
documents ||--|{ document_items : "ประกอบด้วย"
products ||--o{ document_items : "อยู่ในรายการ"
documents ||--o{ delivery_logs : "บันทึกการจัดส่ง"
documents ||--o{ payment_logs : "บันทึกการชำระเงิน"
documents ||--o{ returns : "อ้างอิงการคืนสินค้า"
products ||--o{ returns : "ถูกตีกลับ/ชำรุด"
products ||--o{ stock_logs : "บันทึกเคลื่อนไหวสต็อก"
roles ||--o{ audit_logs : "บันทึกประวัติใช้งาน"
@enduml
```

### 7.2 Use Case Diagram (PlantUML ภาษาไทย)
```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle

actor "เจ้าของร้าน / ผู้บริหาร\n(Owner)" as Owner
actor "พนักงานขาย\n(Sales)" as Sales
actor "พนักงานคลังสินค้า\n(Inventory)" as Inventory

rectangle "ระบบบัญชาคลัง (BanchaKlang)" {
  usecase "เข้าสู่ระบบ / เลือกบทบาท (RBAC)" as UC1
  usecase "ดู Dashboard ภาพรวมแบบเรียลไทม์" as UC2
  usecase "ตรวจสอบยอดสต็อกคงเหลือ" as UC3
  usecase "พรีวิว / พิมพ์เอกสาร A4 / Export PDF" as UC4

  usecase "ดูรายงานยอดขายและกำไรสุทธิ\nรายวัน-รายเดือน (P&L)" as UC5
  usecase "ตรวจสอบประวัติการใช้งานระบบ\n(Audit Logs)" as UC6
  usecase "ดูการตั้งค่าบริษัทและ\nส่งออกรายงาน/สำรองข้อมูล (JSON/CSV)" as UC7

  usecase "จัดการข้อมูลลูกค้าและรูปแบบ VAT" as UC8
  usecase "บันทึกและติดตามความต้องการลูกค้า\n(Requirement Tracking)" as UC9
  usecase "ออกใบเสนอราคา (QT)\nและยืนยันใบแจ้งหนี้ (INV)" as UC10
  usecase "บันทึกการชำระเงิน (เต็ม/แบ่งชำระ)\nและออกใบเสร็จ/ใบกำกับภาษี (REC)" as UC11
  usecase "ยกเลิกเอกสาร" as UC12
  usecase "คำนวณภาษีมูลค่าเพิ่ม (VAT 7%)" as UC13
  usecase "คืนสต็อกอัตโนมัติ\n(Auto Stock Restore)" as UC14

  usecase "ออกใบส่งของ/รับสินค้า (DO)\n(ส่งครบ / แบ่งส่ง)" as UC15
  usecase "ตัดสต็อกเป็นแพ็กอัตโนมัติ" as UC16
  usecase "จัดการคลังสินค้า\n(เพิ่ม-แก้ไข, รับเข้า, ตรวจนับ/ปรับยอด)" as UC17
  usecase "ตั้งค่าจุดแจ้งเตือนสต็อกขั้นต่ำ\n(Low Stock Alert)" as UC18
  usecase "บันทึกสินค้าตีกลับ/ชำรุดเสียหาย\n(คืนสต็อก หรือ Write-off)" as UC19
}

Owner --> UC1
Owner --> UC2
Owner --> UC3
Owner --> UC4
Owner --> UC5
Owner --> UC6
Owner --> UC7

Sales --> UC1
Sales --> UC2
Sales --> UC3
Sales --> UC4
Sales --> UC8
Sales --> UC9
Sales --> UC10
Sales --> UC11
Sales --> UC12

Inventory --> UC1
Inventory --> UC2
Inventory --> UC3
Inventory --> UC4
Inventory --> UC15
Inventory --> UC17
Inventory --> UC18
Inventory --> UC19

UC10 ..> UC13 : <<include>>
UC11 ..> UC13 : <<include>>
UC15 ..> UC16 : <<include>>
UC14 ..> UC12 : <<extend>>
@enduml
```

### 7.3 Sequence Diagram (PlantUML ภาษาไทย)
```plantuml
@startuml
autonumber
skinparam sequenceMessageAlign center

actor "ลูกค้า" as Customer
actor "พนักงานขาย\n(Sales)" as Sales
participant "ระบบบัญชาคลัง" as System
actor "พนักงานคลังสินค้า\n(Inventory)" as Inventory
actor "ผู้บริหาร\n(Owner)" as Owner
database "ฐานข้อมูล" as DB

== 1. บันทึกความต้องการและออกใบเสนอราคา (QT) ==
Customer -> Sales : แจ้งความต้องการสั่งซื้อสินค้า
Sales -> System : บันทึกความต้องการลูกค้า (Requirement)
System -> DB : บันทึกข้อมูลใน requirements
Sales -> System : ตรวจสอบยอดสต็อกคงเหลือ (อ้างอิง)
System -> DB : ดึงข้อมูลสินค้าคงเหลือจาก products
DB --> System : ส่งยอดสต็อกคงเหลือ
System --> Sales : แสดงยอดสต็อกคงเหลือ

Sales -> System : สร้างใบเสนอราคา (QT) และคำนวณ VAT
System -> DB : บันทึกเอกสาร QT + document_items + audit_logs
System --> Sales : แสดงพรีวิวเอกสาร A4 / Export PDF
Sales -> Customer : ส่งใบเสนอราคา (QT) ให้พิจารณา

== 2. ยืนยันใบแจ้งหนี้ (INV) และเลือกขั้นตอนส่งมอบ/รับเงิน ==
Customer --> Sales : อนุมัติใบเสนอราคา
Sales -> System : ส่งต่อ QT เป็นใบแจ้งหนี้ (INV) และยืนยัน
System -> DB : อัปเดตสถานะเอกสารเป็น INV + audit_logs

alt กรณีที่ 1: ส่งของก่อน แล้วค่อยออกใบเสร็จ (DO -> REC)
  System --> Inventory : แจ้งรายการรอจัดส่งสินค้า
  Inventory -> System : ออกใบส่งของ (DO) (ส่งครบ หรือ แบ่งส่ง)
  System -> DB : ตัดสต็อกเป็นแพ็กใน products + บันทึก delivery_logs
  System --> Inventory : พิมพ์ใบส่งของ (DO)
  Inventory -> Customer : จัดส่งสินค้าให้ลูกค้า

  Customer -> Sales : ชำระเงิน (เต็มจำนวน หรือ แบ่งชำระ)
  Sales -> System : บันทึกการชำระเงินและออกใบเสร็จ/ใบกำกับภาษี (REC)
  System -> DB : บันทึก payment_logs + อัปเดตเอกสารเป็น REC
  Sales -> Customer : ส่งมอบใบเสร็จรับเงิน (REC)

else กรณีที่ 2: รับใบเสร็จก่อน แล้วค่อยส่งของ (REC -> DO)
  Customer -> Sales : ชำระเงินล่วงหน้า
  Sales -> System : บันทึกการชำระเงินและออกใบเสร็จ/ใบกำกับภาษี (REC)
  System -> DB : บันทึก payment_logs + อัปเดตเอกสารเป็น REC
  Sales -> Customer : ส่งมอบใบเสร็จรับเงิน (REC)

  System --> Inventory : ส่งต่องานจาก REC เพื่อจัดส่งสินค้า
  Inventory -> System : ออกใบส่งของ (DO) และตัดสต็อก
  System -> DB : ตัดสต็อกเป็นแพ็กใน products + บันทึก delivery_logs
  Inventory -> Customer : จัดส่งสินค้าให้ลูกค้า
end

== 3. กรณีพิเศษ: ยกเลิกเอกสาร หรือ สินค้าตีกลับ/ชำรุด ==
opt ยกเลิกเอกสารที่ตัดสต็อกแล้ว
  Sales -> System : กดยกเลิกเอกสาร
  System -> DB : คืนสต็อกอัตโนมัติ (Auto Stock Restore) + audit_logs
end

opt ลูกค้าส่งคืนสินค้า / สินค้าชำรุด
  Customer -> Inventory : ส่งคืนสินค้าที่เสียหายหรือมีปัญหา
  Inventory -> System : บันทึกใบรับคืนสินค้า (returns)
  alt สินค้าสภาพสมบูรณ์
    System -> DB : รับคืนเข้าสต็อกปกติ (+สต็อกอัตโนมัติ)
  else สินค้าชำรุดเสียหาย
    System -> DB : ตัดเป็นสินค้าเสียหาย (Write-off ต้นทุน P&L)
  end
end

== 4. ตรวจสอบรายงานและภาพรวมธุรกิจ ==
Owner -> System : เปิดดู Dashboard / รายงานรายวัน-รายเดือน (P&L)
System -> DB : ดึงข้อมูลยอดขาย ต้นทุน และสินค้าเสียหาย
DB --> System : ส่งข้อมูลสรุปผลประกอบการ
System --> Owner : แสดงยอดขายสุทธิ กำไรสุทธิ และสถานะสต็อก (ดูอย่างเดียว)
@enduml
```

---

## 8. ข้อมูลจำลองและกรณีทดสอบสำคัญ (Mock Data & Test Scenarios)

ระบบเตรียมข้อมูลจำลองตั้งต้นไว้ใน `js/mockData.js` เพื่อสาธิตและทดสอบครบทุกกรณี:
- **สินค้าเริ่มต้น 7 รายการ** (เช่น `PAP-001` กระดาษ A4, `PEN-001` ปากกาลูกลื่น, `PEN-002` ปากกาไวท์บอร์ด, `OFF-001` ลวดเย็บกระดาษ) โดยมีสินค้า 3 รายการที่ต่ำกว่าจุดแจ้งเตือน (`PEN-002`, `PAP-002`, `OFF-001`) เพื่อทดสอบ **Low Stock Alert**
- **ลูกค้าเริ่มต้น 3 ราย** แบ่งรูปแบบ VAT ครบทั้ง 3 ประเภท (`แยก VAT 7%`, `รวม VAT 7%`, `ไม่มี VAT`)
- **ความต้องการลูกค้า 4 รายการ** ครบทุกสถานะทั้ง 4 ขั้นตอน
- **เอกสารธุรกิจครบทั้ง 4 สถานะ** (`QT`, `DO` แบ่งส่ง, `INV` แบ่งชำระ, `REC` ชำระครบ) และ **เอกสารยอดขายย้อนหลังรายวัน/รายเดือน 4 เดือน** เพื่อทดสอบกราฟเปรียบเทียบและสัญญาณเดือนที่ยอดขายลดลง
- **สินค้าตีกลับ 2 กรณี:** รับคืนเข้าสต็อกปกติ (`RET-2611-01`) และตัดเป็นสินค้าชำรุดเสียหาย (`RET-2611-02`, `lossAmount = 190 บาท`)

---

## 9. วิธีเปิดใช้งานระบบ

1. เปิดไฟล์ `index.html` ผ่าน Web Browser (Chrome, Edge, Safari, Firefox) หรือเปิดผ่าน **VS Code Live Server**
2. เชื่อมต่ออินเทอร์เน็ตเพื่อให้โหลด CDN (React 18, Tailwind CSS v3, Babel Standalone, `html2pdf.js`, Google Fonts)
3. ทดลองสลับบทบาทระหว่าง **ผู้บริหาร**, **พนักงานขาย** และ **พนักงานคลังสินค้า** เพื่อตรวจสอบสิทธิ์การทำงานแต่ละหน้าจอ
