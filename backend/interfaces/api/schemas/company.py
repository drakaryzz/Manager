from pydantic import BaseModel


class CompanyIn(BaseModel):
    name: str
    company_type: str


class ModuleOut(BaseModel):
    key: str
    name: str
    scope: str
    enabled: bool


class CompanyOut(BaseModel):
    name: str
    company_type: str
    enabled_modules: list[ModuleOut]


class CompanyTypeOut(BaseModel):
    key: str
    specific_modules: list[str]
