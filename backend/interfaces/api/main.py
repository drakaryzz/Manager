from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from domain.errors import ValidationError

from interfaces.api.routers import devices

app = FastAPI(title="Manager", description="API del taller de reparaciones")


@app.exception_handler(ValidationError)
async def domain_validation_handler(request: Request, exc: ValidationError):
    # Los errores de las reglas del dominio se devuelven como 422
    return JSONResponse(status_code=422, content={"detail": str(exc)})


app.include_router(devices.router, prefix="/devices", tags=["devices"])