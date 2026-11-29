from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from database import create_db_and_tables, get_session
from models import (
    AuditLog,
    Customer,
    DeliveryLog,
    Document,
    DocumentItem,
    PaymentLog,
    Product,
    Requirement,
    ReturnRecord,
    Role,
    StockLog,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # สร้างฐานข้อมูลและตารางทั้ง 11 ตารางตอนเปิดเซิร์ฟเวอร์
    create_db_and_tables()
    yield


app = FastAPI(
    title="BanchaKlang API (ระบบบัญชาคลัง)",
    description="Backend API ด้วย FastAPI + SQLModel ตาม ER Diagram ทั้ง 11 ตาราง",
    version="1.0.0",
    lifespan=lifespan,
)

# เปิด CORS เพื่อรองรับการเชื่อมต่อจากโฟลเดอร์ Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health Check"])
def root():
    return {
        "message": "BanchaKlang FastAPI + SQLModel is running",
        "docs": "/docs",
    }


# ==================== 1. Roles ====================
@app.get("/roles/", response_model=list[Role], tags=["1. Roles"])
def read_roles(session: Session = Depends(get_session)):
    return session.exec(select(Role)).all()


@app.post("/roles/", response_model=Role, tags=["1. Roles"])
def create_role(role: Role, session: Session = Depends(get_session)):
    session.add(role)
    session.commit()
    session.refresh(role)
    return role


# ==================== 2. Customers ====================
@app.get("/customers/", response_model=list[Customer], tags=["2. Customers"])
def read_customers(session: Session = Depends(get_session)):
    return session.exec(select(Customer)).all()


@app.get("/customers/{customer_id}", response_model=Customer, tags=["2. Customers"])
def read_customer(customer_id: str, session: Session = Depends(get_session)):
    customer = session.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@app.post("/customers/", response_model=Customer, tags=["2. Customers"])
def create_customer(customer: Customer, session: Session = Depends(get_session)):
    session.add(customer)
    session.commit()
    session.refresh(customer)
    return customer


@app.put("/customers/{customer_id}", response_model=Customer, tags=["2. Customers"])
def update_customer(customer_id: str, data: Customer, session: Session = Depends(get_session)):
    customer = session.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    for key, value in data.model_dump(exclude={"id"}).items():
        setattr(customer, key, value)
    session.add(customer)
    session.commit()
    session.refresh(customer)
    return customer


@app.delete("/customers/{customer_id}", tags=["2. Customers"])
def delete_customer(customer_id: str, session: Session = Depends(get_session)):
    customer = session.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    session.delete(customer)
    session.commit()
    return {"ok": True}


# ==================== 3. Products ====================
@app.get("/products/", response_model=list[Product], tags=["3. Products"])
def read_products(session: Session = Depends(get_session)):
    return session.exec(select(Product)).all()


@app.get("/products/{product_id}", response_model=Product, tags=["3. Products"])
def read_product(product_id: str, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@app.post("/products/", response_model=Product, tags=["3. Products"])
def create_product(product: Product, session: Session = Depends(get_session)):
    session.add(product)
    session.commit()
    session.refresh(product)
    return product


@app.put("/products/{product_id}", response_model=Product, tags=["3. Products"])
def update_product(product_id: str, data: Product, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in data.model_dump(exclude={"id"}).items():
        setattr(product, key, value)
    session.add(product)
    session.commit()
    session.refresh(product)
    return product


@app.delete("/products/{product_id}", tags=["3. Products"])
def delete_product(product_id: str, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    session.delete(product)
    session.commit()
    return {"ok": True}


# ==================== 4. Documents ====================
@app.get("/documents/", response_model=list[Document], tags=["4. Documents"])
def read_documents(session: Session = Depends(get_session)):
    return session.exec(select(Document)).all()


@app.get("/documents/{document_id}", response_model=Document, tags=["4. Documents"])
def read_document(document_id: str, session: Session = Depends(get_session)):
    document = session.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@app.post("/documents/", response_model=Document, tags=["4. Documents"])
def create_document(document: Document, session: Session = Depends(get_session)):
    session.add(document)
    session.commit()
    session.refresh(document)
    return document


@app.put("/documents/{document_id}", response_model=Document, tags=["4. Documents"])
def update_document(document_id: str, data: Document, session: Session = Depends(get_session)):
    document = session.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    for key, value in data.model_dump(exclude={"id"}).items():
        setattr(document, key, value)
    session.add(document)
    session.commit()
    session.refresh(document)
    return document


@app.delete("/documents/{document_id}", tags=["4. Documents"])
def delete_document(document_id: str, session: Session = Depends(get_session)):
    document = session.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    session.delete(document)
    session.commit()
    return {"ok": True}


# ==================== 5. Requirements ====================
@app.get("/requirements/", response_model=list[Requirement], tags=["5. Requirements"])
def read_requirements(session: Session = Depends(get_session)):
    return session.exec(select(Requirement)).all()


@app.post("/requirements/", response_model=Requirement, tags=["5. Requirements"])
def create_requirement(req: Requirement, session: Session = Depends(get_session)):
    session.add(req)
    session.commit()
    session.refresh(req)
    return req


@app.put("/requirements/{req_id}", response_model=Requirement, tags=["5. Requirements"])
def update_requirement(req_id: str, data: Requirement, session: Session = Depends(get_session)):
    req = session.get(Requirement, req_id)
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found")
    for key, value in data.model_dump(exclude={"id"}).items():
        setattr(req, key, value)
    session.add(req)
    session.commit()
    session.refresh(req)
    return req


@app.delete("/requirements/{req_id}", tags=["5. Requirements"])
def delete_requirement(req_id: str, session: Session = Depends(get_session)):
    req = session.get(Requirement, req_id)
    if not req:
        raise HTTPException(status_code=404, detail="Requirement not found")
    session.delete(req)
    session.commit()
    return {"ok": True}


# ==================== 6. Document Items ====================
@app.get("/document-items/", response_model=list[DocumentItem], tags=["6. Document Items"])
def read_document_items(document_id: str | None = None, session: Session = Depends(get_session)):
    statement = select(DocumentItem)
    if document_id:
        statement = statement.where(DocumentItem.document_id == document_id)
    return session.exec(statement).all()


@app.post("/document-items/", response_model=DocumentItem, tags=["6. Document Items"])
def create_document_item(item: DocumentItem, session: Session = Depends(get_session)):
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


# ==================== 7. Delivery Logs ====================
@app.get("/delivery-logs/", response_model=list[DeliveryLog], tags=["7. Delivery Logs"])
def read_delivery_logs(document_id: str | None = None, session: Session = Depends(get_session)):
    statement = select(DeliveryLog)
    if document_id:
        statement = statement.where(DeliveryLog.document_id == document_id)
    return session.exec(statement).all()


@app.post("/delivery-logs/", response_model=DeliveryLog, tags=["7. Delivery Logs"])
def create_delivery_log(log: DeliveryLog, session: Session = Depends(get_session)):
    session.add(log)
    session.commit()
    session.refresh(log)
    return log


# ==================== 8. Payment Logs ====================
@app.get("/payment-logs/", response_model=list[PaymentLog], tags=["8. Payment Logs"])
def read_payment_logs(document_id: str | None = None, session: Session = Depends(get_session)):
    statement = select(PaymentLog)
    if document_id:
        statement = statement.where(PaymentLog.document_id == document_id)
    return session.exec(statement).all()


@app.post("/payment-logs/", response_model=PaymentLog, tags=["8. Payment Logs"])
def create_payment_log(log: PaymentLog, session: Session = Depends(get_session)):
    session.add(log)
    session.commit()
    session.refresh(log)
    return log


# ==================== 9. Returns ====================
@app.get("/returns/", response_model=list[ReturnRecord], tags=["9. Returns"])
def read_returns(session: Session = Depends(get_session)):
    return session.exec(select(ReturnRecord)).all()


@app.post("/returns/", response_model=ReturnRecord, tags=["9. Returns"])
def create_return(record: ReturnRecord, session: Session = Depends(get_session)):
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


# ==================== 10. Stock Logs ====================
@app.get("/stock-logs/", response_model=list[StockLog], tags=["10. Stock Logs"])
def read_stock_logs(product_id: str | None = None, session: Session = Depends(get_session)):
    statement = select(StockLog)
    if product_id:
        statement = statement.where(StockLog.product_id == product_id)
    return session.exec(statement).all()


@app.post("/stock-logs/", response_model=StockLog, tags=["10. Stock Logs"])
def create_stock_log(log: StockLog, session: Session = Depends(get_session)):
    session.add(log)
    session.commit()
    session.refresh(log)
    return log


# ==================== 11. Audit Logs ====================
@app.get("/audit-logs/", response_model=list[AuditLog], tags=["11. Audit Logs"])
def read_audit_logs(session: Session = Depends(get_session)):
    return session.exec(select(AuditLog)).all()


@app.post("/audit-logs/", response_model=AuditLog, tags=["11. Audit Logs"])
def create_audit_log(log: AuditLog, session: Session = Depends(get_session)):
    session.add(log)
    session.commit()
    session.refresh(log)
    return log
