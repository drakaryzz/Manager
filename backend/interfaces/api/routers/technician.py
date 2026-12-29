from fastapi import APIRouter, Depends

from interfaces.api.dependencies import get_technician_service, require_permission
from interfaces.api.schemas.technician import (
    TechnicianCreate,
    TechnicianResponse,
    TechnicianUpdate,
)

router = APIRouter()
WRITE = [Depends(require_permission("technicians:write"))]


@router.post("", response_model=TechnicianResponse, status_code=201,
             dependencies=WRITE)
def create_technician(data: TechnicianCreate,
                      service=Depends(get_technician_service)):
    return service.create(data.model_dump())


@router.get("", response_model=list[TechnicianResponse],
            dependencies=[Depends(require_permission("technicians:read"))])
def list_technicians(service=Depends(get_technician_service)):
    return service.list_all()


@router.patch("/{technician_id}", response_model=TechnicianResponse,
              dependencies=WRITE)
def update_technician(technician_id: int, data: TechnicianUpdate,
                      service=Depends(get_technician_service)):
    return service.update(technician_id, data.model_dump(exclude_none=True))


@router.delete("/{technician_id}", status_code=204, dependencies=WRITE)
def delete_technician(technician_id: int,
                      service=Depends(get_technician_service)):
    service.delete(technician_id) 