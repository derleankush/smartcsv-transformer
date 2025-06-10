from pydantic import BaseModel, EmailStr
from typing import Optional

# --- User Schemas ---
class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    name: str
    password: str

class UserLogin(UserBase):
    password: str

class UserPublic(UserBase): # Data to return to the client
    id: int # Assuming you want to return id
    name: str
    # No orm_mode or from_attributes needed when manually constructing from dicts


# --- Token Schemas ---
class TokenData(BaseModel):
    email: Optional[str] = None # Or 'username' depending on your JWT subject

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserPublic # Include user info in token response