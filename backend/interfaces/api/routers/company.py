from fastapi import APIRouter, Depends, HTTPException

from domain.company.company import Company, CompanyType, ModuleInfo, SPECIFIC_MODULES_BY_TYPE, all_modules
from interfaces.api.dependencies import get_company_repository
from interfaces.api.schemas.company import CompanyIn, CompanyOut, CompanyTypeOut, ModuleOut

router = APIRouter()


def _module_out(module: ModuleInfo, enabled: bool) -> ModuleOut:
    return ModuleOut(key=module.key, name=module.name, scope=module.scope.value, enabled=enabled)


def _to_out(company: Company) -> CompanyOut:
    return CompanyOut(
        name=company.name,
        company_type=company.company_type.value,
        enabled_modules=[_module_out(m, True) for m in company.enabled_modules()],
    )


@router.put("", response_model=CompanyOut)
def configure_company(payload: CompanyIn, repo=Depends(get_company_repository)):
    """Set the company name and type. The type decides which specific modules are enabled."""
    company = Company(payload.name, payload.company_type)
    repo.save(company)
    return _to_out(company)


@router.get("", response_model=CompanyOut)
def get_company(repo=Depends(get_company_repository)):
    company = repo.get()
    if company is None:
        raise HTTPException(status_code=404, detail="The company is not configured yet.")
    return _to_out(company)


@router.get("/types", response_model=list[CompanyTypeOut])
def list_company_types():
    """Company types the user can choose from, with the specific modules each one enables."""
    return [
        CompanyTypeOut(key=t.value, specific_modules=[m.key for m in SPECIFIC_MODULES_BY_TYPE[t]])
        for t in CompanyType
    ]


@router.get("/modules", response_model=list[ModuleOut])
def list_modules(repo=Depends(get_company_repository)):
    """Every module of the system, marked as enabled or not for the current company."""
    company = repo.get()
    return [_module_out(m, company is not None and company.is_enabled(m.key)) for m in all_modules()]
