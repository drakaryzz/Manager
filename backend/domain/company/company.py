"""Company profile: the company type decides which specific modules are enabled."""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

from domain.errors import ValidationError


class ModuleScope(str, Enum):
    CORE = "core"          # available to every company
    SPECIFIC = "specific"  # only enabled for some company types


@dataclass(frozen=True)
class ModuleInfo:
    key: str
    name: str
    scope: ModuleScope


class CompanyType(str, Enum):
    GENERAL = "general"
    REPAIR_WORKSHOP = "repair_workshop"
    # To support a new kind of business: add a type here, its specific modules
    # below, and register them in SPECIFIC_MODULES_BY_TYPE.


# --- Core modules (every company) -------------------------------------------
ACCOUNTING = ModuleInfo("accounting", "Accounting", ModuleScope.CORE)
HUMAN_RESOURCES = ModuleInfo("human_resources", "Human resources", ModuleScope.CORE)
FIXED_ASSETS = ModuleInfo("fixed_assets", "Fixed assets", ModuleScope.CORE)
WORK_PLANS = ModuleInfo("work_plans", "Work plans", ModuleScope.CORE)
INVENTORY = ModuleInfo("inventory", "Inventory", ModuleScope.CORE)
EVALUATIONS = ModuleInfo("evaluations", "Evaluations", ModuleScope.CORE)

CORE_MODULES = (ACCOUNTING, HUMAN_RESOURCES, FIXED_ASSETS, WORK_PLANS, INVENTORY, EVALUATIONS)

# --- Specific modules (depend on the company type) --------------------------
WORKSHOP_DEVICES = ModuleInfo(
    "workshop_devices", "Workshop devices (electrical and mechanical)", ModuleScope.SPECIFIC)

SPECIFIC_MODULES_BY_TYPE: dict[CompanyType, tuple[ModuleInfo, ...]] = {
    CompanyType.GENERAL: (),
    CompanyType.REPAIR_WORKSHOP: (WORKSHOP_DEVICES,),
}


def modules_for(company_type: CompanyType) -> tuple[ModuleInfo, ...]:
    return CORE_MODULES + SPECIFIC_MODULES_BY_TYPE[company_type]


def all_modules() -> tuple[ModuleInfo, ...]:
    specific = []
    for modules in SPECIFIC_MODULES_BY_TYPE.values():
        for module in modules:
            if module not in specific:
                specific.append(module)
    return CORE_MODULES + tuple(specific)


class Company:
    def __init__(self, name, company_type):
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("The company name is required.")
        try:
            self._type = CompanyType(str(company_type).strip().lower())
        except ValueError:
            valid = ", ".join(t.value for t in CompanyType)
            raise ValidationError(f"Company type must be one of: {valid}.") from None
        self._name = name.strip()

    @property
    def name(self) -> str:
        return self._name

    @property
    def company_type(self) -> CompanyType:
        return self._type

    def enabled_modules(self) -> tuple[ModuleInfo, ...]:
        return modules_for(self._type)

    def is_enabled(self, module_key: str) -> bool:
        return any(m.key == module_key for m in self.enabled_modules())
