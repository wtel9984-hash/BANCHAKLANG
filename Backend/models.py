from datetime import date, datetime
from decimal import Decimal
from sqlmodel import Field, SQLModel


# 1. บทบาทผู้ใช้งาน (roles)
class Role(SQLModel, table=True):
    __tablename__ = "roles"

    id: str = Field(primary_key=True, description="OWNER, SALES, INVENTORY")
    name: str = Field(index=True)
    user_name: str
    badge: str | None = None


# 2. ข้อมูลลูกค้า (customers)
class Customer(SQLModel, table=True):
    __tablename__ = "customers"

    id: str = Field(primary_key=True)
    name: str = Field(index=True)
    type: str | None = None
    contact_name: str | None = None
    phone: str | None = None
    tax_id: str | None = None
    credit_term: str | None = None
    default_vat: str | None = None
    address: str | None = None
    total_purchase: Decimal = Field(default=Decimal("0.00"))


# 3. สินค้าในคลัง (products)
class Product(SQLModel, table=True):
    __tablename__ = "products"

    id: str = Field(primary_key=True)
    name: str = Field(index=True)
    category: str | None = Field(default=None, index=True)
    unit: str | None = None
    cost_price: Decimal = Field(default=Decimal("0.00"))
    selling_price: Decimal = Field(default=Decimal("0.00"))
    stock: int = Field(default=0)
    min_stock: int = Field(default=0)
    location: str | None = None


# 4. เอกสารธุรกิจ (documents)
class Document(SQLModel, table=True):
    __tablename__ = "documents"

    id: str = Field(primary_key=True)
    type: str = Field(index=True, description="QT, INV, DO, REC")
    customer_id: str = Field(foreign_key="customers.id", index=True)
    doc_date: date | None = None
    due_date: date | None = None
    status: str | None = Field(default=None, index=True)
    delivery_mode: str | None = None
    payment_mode: str | None = None
    vat_type: str | None = None
    stock_deducted: bool = Field(default=False)
    delivered_packs: int = Field(default=0)
    paid_amount: Decimal = Field(default=Decimal("0.00"))


# 5. ความต้องการลูกค้า (requirements)
class Requirement(SQLModel, table=True):
    __tablename__ = "requirements"

    id: str = Field(primary_key=True)
    customer_id: str = Field(foreign_key="customers.id", index=True)
    linked_doc_id: str | None = Field(default=None, foreign_key="documents.id", index=True)
    title: str = Field(index=True)
    requested_items: str | None = None
    estimated_budget: Decimal = Field(default=Decimal("0.00"))
    due_date: date | None = None
    stage: str | None = Field(default="รับเรื่องแล้ว", index=True)
    assigned_to: str | None = None
    note: str | None = None


# 6. รายการสินค้าในเอกสาร (document_items)
class DocumentItem(SQLModel, table=True):
    __tablename__ = "document_items"

    id: int | None = Field(default=None, primary_key=True)
    document_id: str = Field(foreign_key="documents.id", index=True)
    product_id: str = Field(foreign_key="products.id", index=True)
    qty: int = Field(default=1)
    price: Decimal = Field(default=Decimal("0.00"))
    cost: Decimal = Field(default=Decimal("0.00"))


# 7. ประวัติการจัดส่งสินค้า (delivery_logs)
class DeliveryLog(SQLModel, table=True):
    __tablename__ = "delivery_logs"

    id: int | None = Field(default=None, primary_key=True)
    document_id: str = Field(foreign_key="documents.id", index=True)
    delivery_date: date | None = None
    qty: int = Field(default=0)
    note: str | None = None
    recorded_by: str | None = None


# 8. ประวัติการชำระเงิน (payment_logs)
class PaymentLog(SQLModel, table=True):
    __tablename__ = "payment_logs"

    id: int | None = Field(default=None, primary_key=True)
    document_id: str = Field(foreign_key="documents.id", index=True)
    payment_date: date | None = None
    amount: Decimal = Field(default=Decimal("0.00"))
    method: str | None = None
    note: str | None = None
    recorded_by: str | None = None


# 9. สินค้าตีกลับและชำรุด (returns)
class ReturnRecord(SQLModel, table=True):
    __tablename__ = "returns"

    id: str = Field(primary_key=True)
    ref_doc_id: str = Field(foreign_key="documents.id", index=True)
    product_id: str = Field(foreign_key="products.id", index=True)
    return_date: date | None = None
    qty: int = Field(default=1)
    reason: str | None = None
    action: str | None = None
    loss_amount: Decimal = Field(default=Decimal("0.00"))
    recorded_by: str | None = None


# 10. ประวัติการเคลื่อนไหวสต็อก (stock_logs)
class StockLog(SQLModel, table=True):
    __tablename__ = "stock_logs"

    id: str = Field(primary_key=True)
    product_id: str = Field(foreign_key="products.id", index=True)
    kind: str = Field(index=True, description="STOCK_IN, ADJUST")
    log_date: date | None = None
    ref_no: str | None = None
    supplier: str | None = None
    before_stock: int = Field(default=0)
    delta: int = Field(default=0)
    after_stock: int = Field(default=0)
    old_cost: Decimal = Field(default=Decimal("0.00"))
    new_cost: Decimal = Field(default=Decimal("0.00"))
    reason: str | None = None
    recorded_by: str | None = None


# 11. ประวัติการใช้งานระบบ (audit_logs)
class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_logs"

    id: str = Field(primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.now, index=True)
    role_id: str = Field(foreign_key="roles.id", index=True)
    user_name: str | None = None
    category: str | None = None
    action: str | None = None
    detail: str | None = None
