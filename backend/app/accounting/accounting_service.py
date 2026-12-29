"""Presupuestos y contabilidad. El dinero se guarda en céntimos (enteros)
para evitar errores de redondeo."""
from datetime import date

from domain.errors import Conflict, NotFound, ValidationError


def _cents(amount: float) -> int:
    return round(amount * 100)


def _money(row: dict) -> dict:
    """Convierte las columnas *_cents en importes normales para responder."""
    return {key.removesuffix("_cents"): value / 100 if key.endswith("_cents") else value
            for key, value in row.items()}


class AccountingService:
    def __init__(self, budgets, transactions, orders):
        self._budgets = budgets
        self._transactions = transactions
        self._orders = orders

    def create_budget(self, work_order_id: int, labor_hours: float,
                      hourly_rate: float, parts_cost: float):
        order = self._orders.get(work_order_id)
        if order is None:
            raise NotFound("Work order not found")
        if order["status"] == "cancelled":
            raise ValidationError("A cancelled order cannot have a budget.")
        rate, parts = _cents(hourly_rate), _cents(parts_cost)
        return _money(self._budgets.add({
            "work_order_id": work_order_id, "labor_hours": labor_hours,
            "hourly_rate_cents": rate, "parts_cents": parts,
            "total_cents": round(labor_hours * rate) + parts,
            "status": "draft", "created_at": date.today().isoformat()}))

    def list_budgets(self, **filters):
        return [_money(row) for row in self._budgets.list(**filters)]

    def decide_budget(self, budget_id: int, status: str):
        self._budgets.lock()
        budget = self._budgets.get(budget_id)
        if budget is None:
            raise NotFound("Budget not found")
        if budget["status"] != "draft":
            raise Conflict("This budget was already decided.")
        if status == "approved" and self._budgets.list(
                work_order_id=budget["work_order_id"], status="approved"):
            raise Conflict("This work order already has an approved budget.")
        return _money(self._budgets.update(budget_id, {"status": status}))

    def add_transaction(self, kind: str, amount: float, concept: str,
                        budget_id: int | None = None):
        cents = _cents(amount)
        if budget_id is not None:
            if kind != "income":
                raise ValidationError("Only income can be linked to a budget.")
            self._transactions.lock()
            budget = self._budgets.get(budget_id)
            if budget is None:
                raise NotFound("Budget not found")
            if budget["status"] != "approved":
                raise ValidationError("The budget is not approved.")
            paid = sum(t["amount_cents"]
                       for t in self._transactions.list(budget_id=budget_id))
            if paid + cents > budget["total_cents"]:
                raise ValidationError("The payment exceeds the budget total.")
        return _money(self._transactions.add({
            "kind": kind, "amount_cents": cents, "concept": concept,
            "budget_id": budget_id, "date": date.today().isoformat()}))

    def list_transactions(self):
        return [_money(row) for row in self._transactions.list()]

    def summary(self):
        rows = self._transactions.list()
        income = sum(r["amount_cents"] for r in rows if r["kind"] == "income")
        expense = sum(r["amount_cents"] for r in rows if r["kind"] == "expense")
        return {"income": income / 100, "expense": expense / 100,
                "balance": (income - expense) / 100}