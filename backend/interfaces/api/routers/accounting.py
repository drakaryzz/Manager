from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from domain.accounting.accounting import Account, JournalEntry, JournalLine, trial_balance
from domain.errors import ValidationError
from interfaces.api.dependencies import get_account_repository, get_journal_entry_repository
from interfaces.api.schemas.accounting import (
    AccountCreate, AccountOut, JournalEntryCreate, JournalEntryOut, JournalLineIn, TrialBalanceRow)

router = APIRouter()


def _account_out(a: Account) -> AccountOut:
    return AccountOut(code=a.code, name=a.name, account_type=a.account_type)


def _entry_out(e: JournalEntry) -> JournalEntryOut:
    return JournalEntryOut(
        id=e.id, entry_date=e.entry_date, description=e.description, total=e.total,
        lines=[JournalLineIn(account_code=l.account_code, debit=l.debit, credit=l.credit)
               for l in e.lines])


@router.post("/accounts", response_model=AccountOut, status_code=status.HTTP_201_CREATED)
def create_account(payload: AccountCreate, accounts=Depends(get_account_repository)):
    account = Account(payload.code, payload.name, payload.account_type)
    if accounts.get(account.code) is not None:
        raise HTTPException(status_code=409, detail="Account already exists")
    accounts.add(account)
    return _account_out(account)


@router.get("/accounts", response_model=list[AccountOut])
def list_accounts(accounts=Depends(get_account_repository)):
    return [_account_out(a) for a in sorted(accounts.list_all(), key=lambda a: a.code)]


@router.post("/entries", response_model=JournalEntryOut, status_code=status.HTTP_201_CREATED)
def create_entry(payload: JournalEntryCreate,
                 entries=Depends(get_journal_entry_repository),
                 accounts=Depends(get_account_repository)):
    lines = [JournalLine(line.account_code, line.debit, line.credit) for line in payload.lines]
    for line in lines:
        if accounts.get(line.account_code) is None:
            raise ValidationError(f"Unknown account code: {line.account_code}.")
    entry = JournalEntry(uuid4().hex, payload.entry_date, payload.description, lines)
    entries.add(entry)
    return _entry_out(entry)


@router.get("/entries", response_model=list[JournalEntryOut])
def list_entries(entries=Depends(get_journal_entry_repository)):
    return [_entry_out(e) for e in entries.list_all()]


@router.get("/trial-balance", response_model=list[TrialBalanceRow])
def get_trial_balance(entries=Depends(get_journal_entry_repository),
                      accounts=Depends(get_account_repository)):
    return trial_balance(accounts.list_all(), entries.list_all())
