from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from domain.errors import AuthenticationError, Conflict, NotFound, ValidationError

from interfaces.api.audit import audit_middleware
from interfaces.api.routers import (accounting, devices, maintenance, reports,
                                    technician, users, work_orders)

app = FastAPI(title="Manager", description="API del taller de reparaciones")
app.middleware("http")(audit_middleware)


@app.exception_handler(ValidationError)
async def domain_validation_handler(request: Request, exc: ValidationError):
    # Los errores de las reglas del dominio se devuelven como 422
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.exception_handler(Conflict)
async def conflict_handler(request: Request, exc: Conflict):
    return JSONResponse(status_code=409, content={"detail": str(exc)})


@app.exception_handler(NotFound)
async def not_found_handler(request: Request, exc: NotFound):
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(AuthenticationError)
async def authentication_handler(request: Request, exc: AuthenticationError):
    return JSONResponse(status_code=401, content={"detail": str(exc)},
                        headers={"WWW-Authenticate": "Bearer"})


app.include_router(devices.router, prefix="/devices", tags=["devices"])
app.include_router(technician.router, prefix="/technicians", tags=["technicians"])
app.include_router(users.auth_router, prefix="/auth", tags=["auth"])
app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(work_orders.router, prefix="/work-orders", tags=["work orders"])
app.include_router(accounting.router, tags=["budgets and accounting"])
app.include_router(maintenance.router, tags=["evaluations and maintenance"])
app.include_router(reports.router, tags=["reports and audit"])