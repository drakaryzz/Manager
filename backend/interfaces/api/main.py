from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse

from domain.errors import AuthenticationError, Conflict, NotFound, ValidationError

from interfaces.api.dependencies import get_current_user
from interfaces.api.routers import devices, technician, users

app = FastAPI(title="Manager", description="API del taller de reparaciones")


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


app.include_router(devices.router, prefix="/devices", tags=["devices"],
                   dependencies=[Depends(get_current_user)])
app.include_router(technician.router, prefix="/technicians", tags=["technicians"])
app.include_router(users.auth_router, prefix="/auth", tags=["auth"])
app.include_router(users.router, prefix="/users", tags=["users"])