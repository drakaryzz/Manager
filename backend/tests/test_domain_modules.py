from datetime import date

import pytest

from domain.accounting.accounting import Account, JournalEntry, JournalLine, trial_balance
from domain.company.company import Company, CompanyType
from domain.errors import ValidationError
from domain.evaluations.evaluation import Evaluation
from domain.fixed_assets.asset import FixedAsset
from domain.inventory.item import InventoryItem
from domain.work_plans.plan import Task, WorkPlan


def test_company_modules_by_type():
    general = Company("Acme", "general")
    workshop = Company("Taller", "repair_workshop")
    assert not general.is_enabled("workshop_devices")
    assert workshop.is_enabled("workshop_devices")
    assert general.is_enabled("accounting") and workshop.is_enabled("accounting")
    assert workshop.company_type is CompanyType.REPAIR_WORKSHOP


def test_company_validation():
    with pytest.raises(ValidationError):
        Company("", "general")
    with pytest.raises(ValidationError):
        Company("Acme", "bakery")


def test_journal_entry_must_balance():
    lines = [JournalLine("101", debit=100), JournalLine("401", credit=90)]
    with pytest.raises(ValidationError):
        JournalEntry("1", date(2026, 12, 1), "Bad", lines)


def test_journal_line_needs_exactly_one_side():
    with pytest.raises(ValidationError):
        JournalLine("101", debit=10, credit=10)
    with pytest.raises(ValidationError):
        JournalLine("101")


def test_trial_balance_balances():
    accounts = [Account("101", "Cash", "asset"), Account("401", "Sales", "income")]
    entry = JournalEntry("1", date(2026, 12, 1), "Sale",
                         [JournalLine("101", debit=100), JournalLine("401", credit=100)])
    rows = {r["code"]: r for r in trial_balance(accounts, [entry])}
    assert rows["101"]["balance"] == 100 and rows["401"]["balance"] == 100


def test_fixed_asset_straight_line():
    asset = FixedAsset("a", "Lathe", 1000, date(2020, 1, 1), 10, 100)
    assert asset.annual_depreciation == pytest.approx(90)
    assert asset.book_value(date(2020, 1, 1)) == pytest.approx(1000)
    assert asset.book_value(date(2100, 1, 1)) == pytest.approx(100)  # never below residual


def test_fixed_asset_validation():
    with pytest.raises(ValidationError):
        FixedAsset("a", "Lathe", 1000, date(2020, 1, 1), 10, 1000)  # residual == cost


def test_work_plan_progress_and_dates():
    plan = WorkPlan("p", "Plan", date(2026, 1, 1), date(2026, 2, 1), [Task("A"), Task("B")])
    plan.complete_task(1)
    assert plan.progress_percent == pytest.approx(50)
    with pytest.raises(ValidationError):
        plan.complete_task(5)
    with pytest.raises(ValidationError):
        WorkPlan("p", "Plan", date(2026, 2, 1), date(2026, 1, 1), [Task("A")])


def test_inventory_stock_rules():
    item = InventoryItem("bolt-1", "Bolt", "pcs", min_stock=5)
    assert item.sku == "BOLT-1"
    item.add_stock(10)
    with pytest.raises(ValidationError):
        item.remove_stock(11)
    item.remove_stock(6)
    assert item.is_low_stock


def test_evaluation_rating():
    assert Evaluation("e", "x", "2026", {"a": 5, "b": 4}).rating == "excellent"
    assert Evaluation("e", "x", "2026", {"a": 1, "b": 2}).rating == "needs improvement"
    with pytest.raises(ValidationError):
        Evaluation("e", "x", "2026", {"a": 6})
