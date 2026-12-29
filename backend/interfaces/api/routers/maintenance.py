from fastapi import APIRouter, Depends

from interfaces.api.dependencies import get_maintenance_service, require_permission
from interfaces.api.schemas.operations import EvaluationCreate, MaintenanceCreate

router = APIRouter()
READ = [Depends(require_permission("maintenance:read"))]
WRITE = [Depends(require_permission("maintenance:write"))]


@router.post("/evaluations", status_code=201, dependencies=WRITE)
def create_evaluation(data: EvaluationCreate,
                      service=Depends(get_maintenance_service)):
    return service.evaluate(**data.model_dump())


@router.get("/evaluations", dependencies=READ)
def list_evaluations(device_id: str | None = None,
                     service=Depends(get_maintenance_service)):
    return service.list_evaluations(device_id)


@router.post("/maintenance", status_code=201, dependencies=WRITE)
def schedule_maintenance(data: MaintenanceCreate,
                         service=Depends(get_maintenance_service)):
    return service.schedule(**data.model_dump())


@router.get("/maintenance", dependencies=READ)
def list_maintenance(pending: bool = False,
                     service=Depends(get_maintenance_service)):
    return service.list_maintenance(pending)


@router.patch("/maintenance/{maintenance_id}/complete", dependencies=WRITE)
def complete_maintenance(maintenance_id: int,
                         service=Depends(get_maintenance_service)):
    return service.complete(maintenance_id)