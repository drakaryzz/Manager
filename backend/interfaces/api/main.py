from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse

from domain.company.company import (
    ACCOUNTING, EVALUATIONS, FIXED_ASSETS, HUMAN_RESOURCES, INVENTORY, WORK_PLANS,
    WORKSHOP_DEVICES)
from domain.errors import ValidationError
from interfaces.api.dependencies import require_module
from interfaces.api.routers import (
    accounting, company, devices, evaluations, fixed_assets, human_resources, inventory,
    work_plans)

app = FastAPI(title="Manager", description="General-purpose business management API")


@app.exception_handler(ValidationError)
async def domain_validation_handler(request: Request, exc: ValidationError):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


# Company profile: always available (it decides which modules are enabled)
app.include_router(company.router, prefix="/company", tags=["company"])

# Core modules: enabled for every company type
app.include_router(accounting.router, prefix="/accounting", tags=["accounting"],
                   dependencies=[Depends(require_module(ACCOUNTING.key))])
app.include_router(human_resources.router, prefix="/human-resources", tags=["human resources"],
                   dependencies=[Depends(require_module(HUMAN_RESOURCES.key))])
app.include_router(fixed_assets.router, prefix="/fixed-assets", tags=["fixed assets"],
                   dependencies=[Depends(require_module(FIXED_ASSETS.key))])
app.include_router(work_plans.router, prefix="/work-plans", tags=["work plans"],
                   dependencies=[Depends(require_module(WORK_PLANS.key))])
app.include_router(inventory.router, prefix="/inventory", tags=["inventory"],
                   dependencies=[Depends(require_module(INVENTORY.key))])
app.include_router(evaluations.router, prefix="/evaluations", tags=["evaluations"],
                   dependencies=[Depends(require_module(EVALUATIONS.key))])

# Specific modules: enabled only for some company types
app.include_router(devices.router, prefix="/devices", tags=["workshop devices"],
                   dependencies=[Depends(require_module(WORKSHOP_DEVICES.key))])
