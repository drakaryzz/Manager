from datetime import date

from pydantic import BaseModel


class AccountCreate(BaseModel):
    code: str
    name: str
    account_type: str  # asset, liability, equity, income, expense


class AccountOut(BaseModel):
    code: str
    name: str
    account_type: str


class JournalLineIn(BaseModel):
    account_code: str
    debit: float = 0
    credit: float = 0


class JournalEntryCreate(BaseModel):
    entry_date: date
    description: str
    lines: list[JournalLineIn]


class JournalEntryOut(BaseModel):
    id: str
    entry_date: date
    description: str
    lines: list[JournalLineIn]
    total: float


class TrialBalanceRow(BaseModel):
    code: str
    name: str
    account_type: str
    debit: float
    credit: float
    balance: float
