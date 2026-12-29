from typing import Literal
from pydantic import BaseModel, Field

Role = Literal["admin", "user", "technician", "accountant"]


class LoginRequest(BaseModel):
    username: str = Field(max_length=50)
    password: str = Field(max_length=128)


class UserCreate(BaseModel):
    username: str = Field(max_length=50)
    password: str = Field(max_length=128)
    role: Role = "user"


class UserOut(BaseModel):
    username: str
    role: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserUpdate(BaseModel):
    role: Role | None = None
    password: str | None = Field(default=None, max_length=128)


#class UserUpdate(BaseModel):
    #role: Literal["admin", "accountant", "user"] | None = None