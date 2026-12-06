"""Accounting: chart of accounts, balanced journal entries and trial balance."""
from __future__ import annotations

import re
from datetime import date

from domain.errors import ValidationError

ACCOUNT_TYPES = ("asset", "liability", "equity", "income", "expense")
_CODE_PATTERN = re.compile(r"[0-9]{1,10}")


def _is_number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


class Account:
    def __init__(self, code, name, account_type):
        if not isinstance(code, str) or not _CODE_PATTERN.fullmatch(code.strip()):
            raise ValidationError("The account code must be 1 to 10 digits.")
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("The account name is required.")
        kind = str(account_type).strip().lower()
        if kind not in ACCOUNT_TYPES:
            raise ValidationError(f"Account type must be one of: {', '.join(ACCOUNT_TYPES)}.")
        self.code = code.strip()
        self.name = name.strip()
        self.account_type = kind


class JournalLine:
    def __init__(self, account_code, debit=0, credit=0):
        if not _is_number(debit) or not _is_number(credit) or debit < 0 or credit < 0:
            raise ValidationError("Debit and credit must be numbers greater than or equal to 0.")
        if (debit > 0) == (credit > 0):
            raise ValidationError("Each line needs either a debit or a credit (not both, not none).")
        self.account_code = str(account_code).strip()
        self.debit = round(float(debit), 2)
        self.credit = round(float(credit), 2)


class JournalEntry:
    def __init__(self, id, entry_date, description, lines):
        if not isinstance(entry_date, date):
            raise ValidationError("The entry date is not valid.")
        if not isinstance(description, str) or not description.strip():
            raise ValidationError("The entry description is required.")
        if not isinstance(lines, (list, tuple)) or len(lines) < 2:
            raise ValidationError("An entry needs at least two lines.")
        total_debit = round(sum(line.debit for line in lines), 2)
        total_credit = round(sum(line.credit for line in lines), 2)
        if total_debit != total_credit:
            raise ValidationError(
                f"The entry is not balanced: debits {total_debit} != credits {total_credit}.")
        self.id = id
        self.entry_date = entry_date
        self.description = description.strip()
        self.lines = tuple(lines)
        self.total = total_debit


def trial_balance(accounts, entries) -> list[dict]:
    totals = {a.code: [0.0, 0.0] for a in accounts}
    for entry in entries:
        for line in entry.lines:
            if line.account_code in totals:
                totals[line.account_code][0] += line.debit
                totals[line.account_code][1] += line.credit
    rows = []
    for account in sorted(accounts, key=lambda a: a.code):
        debit, credit = (round(v, 2) for v in totals[account.code])
        # Assets and expenses grow with debits; the rest grow with credits
        balance = debit - credit if account.account_type in ("asset", "expense") else credit - debit
        rows.append({"code": account.code, "name": account.name,
                     "account_type": account.account_type,
                     "debit": debit, "credit": credit, "balance": round(balance, 2)})
    return rows
