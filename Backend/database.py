from collections.abc import Generator
from sqlmodel import Session, SQLModel, create_engine

# ใช้ SQLite ชั่วคราวตามตัวอย่าง SQLModel Tutorial (ไม่ต้องติดตั้ง PostgreSQL ก่อน)
sqlite_file_name = "database.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"

connect_args = {"check_same_thread": False}
engine = create_engine(sqlite_url, echo=True, connect_args=connect_args)

# ------------------------------------------------------------------
# เมื่อพร้อมเปลี่ยนไปใช้ PostgreSQL จริง ให้เปลี่ยน engine เป็นตัวอย่างด้านล่าง:
# database_url = "postgresql+psycopg://postgres:password@localhost:5432/banchaklang"
# engine = create_engine(database_url, echo=True)
# ------------------------------------------------------------------


def create_db_and_tables() -> None:
    SQLModel.metadata.create_all(engine)


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
