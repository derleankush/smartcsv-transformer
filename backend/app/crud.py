from mysql.connector.cursor_cext import CMySQLCursor # For type hinting
from . import schemas # Using schemas for request/response, not ORM models
from passlib.context import CryptContext
from typing import Optional, Dict, Any

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def get_user_by_email(cursor: CMySQLCursor, email: str) -> Optional[Dict[str, Any]]:
    query = "SELECT id, name, email, hashed_password FROM users WHERE email = %s"
    cursor.execute(query, (email,))
    user_data = cursor.fetchone()
    if user_data:
        # Convert tuple to dict
        columns = [col[0] for col in cursor.description]
        return dict(zip(columns, user_data))
    return None

def create_user(cursor: CMySQLCursor, user: schemas.UserCreate) -> Dict[str, Any]:
    hashed_password = get_password_hash(user.password)
    query = "INSERT INTO users (name, email, hashed_password) VALUES (%s, %s, %s)"
    cursor.execute(query, (user.name, user.email, hashed_password))
    # To return the created user data, including the new ID
    user_id = cursor.lastrowid
    return {"id": user_id, "name": user.name, "email": user.email}