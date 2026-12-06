# backend/interfaces/api/dependencies.py
from functools import lru_cache

from fastapi import Depends, HTTPException, status

from infrastructure.repositories.in_memory import InMemoryCompanyRepository, InMemoryRepository


@lru_cache
def get_company_repository() -> InMemoryCompanyRepository:
    return InMemoryCompanyRepository()


@lru_cache
def get_device_repository() -> InMemoryRepository:
    return InMemoryRepository("id")


@lru_cache
def get_account_repository() -> InMemoryRepository:
    return InMemoryRepository("code")


@lru_cache
def get_journal_entry_repository() -> InMemoryRepository:
    return InMemoryRepository("id")


@lru_cache
def get_employee_repository() -> InMemoryRepository:
    return InMemoryRepository("id")


@lru_cache
def get_fixed_asset_repository() -> InMemoryRepository:
    return InMemoryRepository("id")


@lru_cache
def get_work_plan_repository() -> InMemoryRepository:
    return InMemoryRepository("id")


@lru_cache
def get_inventory_repository() -> InMemoryRepository:
    return InMemoryRepository("sku")


@lru_cache
def get_evaluation_repository() -> InMemoryRepository:
    return InMemoryRepository("id")


_CACHED_PROVIDERS = (
    get_company_repository, get_device_repository, get_account_repository,
    get_journal_entry_repository, get_employee_repository, get_fixed_asset_repository,
    get_work_plan_repository, get_inventory_repository, get_evaluation_repository,
)


def reset_repositories() -> None:
    """Empty every in-memory repository (used by the tests)."""
    for provider in _CACHED_PROVIDERS:
        provider.cache_clear()


def require_module(module_key: str):
    """Dependency that blocks a router unless its module is enabled for the company."""

    def checker(company_repo=Depends(get_company_repository)) -> None:
        company = company_repo.get()
        if company is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The company is not configured yet. Use PUT /company first.")
        if not company.is_enabled(module_key):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"The module '{module_key}' is not enabled for this company type.")

    return checker
