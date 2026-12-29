from fastapi import APIRouter, Depends

from interfaces.api.dependencies import get_accounting_service, require_permission
from interfaces.api.schemas.operations import (BudgetCreate, BudgetDecision,
                                               TransactionCreate)

router = APIRouter()
READ = [Depends(require_permission("budgets:read"))]
WRITE = [Depends(require_permission("budgets:write"))]


@router.post("/budgets", status_code=201, dependencies=WRITE)
def create_budget(data: BudgetCreate, service=Depends(get_accounting_service)):
    return service.create_budget(**data.model_dump())


@router.get("/budgets", dependencies=READ)
def list_budgets(service=Depends(get_accounting_service)):
    return service.list_budgets()


@router.patch("/budgets/{budget_id}", dependencies=WRITE)
def decide_budget(budget_id: int, data: BudgetDecision,
                  service=Depends(get_accounting_service)):
    return service.decide_budget(budget_id, data.status)


@router.post("/accounting/transactions", status_code=201, dependencies=WRITE)
def add_transaction(data: TransactionCreate,
                    service=Depends(get_accounting_service)):
    return service.add_transaction(**data.model_dump())


# Ver los movimientos y el saldo requiere permiso de escritura contable
@router.get("/accounting/transactions", dependencies=WRITE)
def list_transactions(service=Depends(get_accounting_service)):
    return service.list_transactions()


@router.get("/accounting/summary", dependencies=WRITE)
def accounting_summary(service=Depends(get_accounting_service)):
    return service.summary()