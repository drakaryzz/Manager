from dataclasses import replace

from fastapi import APIRouter, Depends

from domain.errors import Conflict, NotFound
from domain.technician.technician import Technician
from interfaces.api.dependencies import (
    get_current_user,
    get_device_repository,
    get_technician_repository,
    require_admin,
)
from interfaces.api.schemas.technician import (
    TechnicianCreate,
    TechnicianResponse,
    TechnicianUpdate,
)

router = APIRouter()


def _find(repo, technician_id: int) -> Technician:
    technician = repo.get(technician_id)
    if technician is None:
        raise NotFound("Technician not found")
    return technician


@router.post("", response_model=TechnicianResponse, status_code=201,
             dependencies=[Depends(require_admin)])
def create_technician(data: TechnicianCreate,
                      repo=Depends(get_technician_repository)):
    technician = Technician(**data.model_dump())
    return repo.add(technician)


@router.get("", response_model=list[TechnicianResponse],
            dependencies=[Depends(get_current_user)])
def list_technicians(repo=Depends(get_technician_repository)):
    return repo.list_all()


@router.get("/{technician_id}", response_model=TechnicianResponse,
            dependencies=[Depends(get_current_user)])
def get_technician(technician_id: int, repo=Depends(get_technician_repository)):
    return _find(repo, technician_id)


@router.patch("/{technician_id}", response_model=TechnicianResponse,
              dependencies=[Depends(require_admin)])
def update_technician(technician_id: int, data: TechnicianUpdate,
                      repo=Depends(get_technician_repository),
                      devices=Depends(get_device_repository)):
    current = _find(repo, technician_id)
    # replace() vuelve a ejecutar las validaciones del dominio
    updated = replace(current, **data.model_dump(exclude_none=True))
    changes_work = not updated.active or updated.specialty != current.specialty
    if changes_work and devices.has_pending(technician_id):
        raise Conflict("Reassign the technician's pending devices first.")
    repo.update(updated)
    return updated


@router.delete("/{technician_id}", status_code=204,
               dependencies=[Depends(require_admin)])
def delete_technician(technician_id: int,
                      repo=Depends(get_technician_repository),
                      devices=Depends(get_device_repository)):
    _find(repo, technician_id)
    if devices.has_technician((technician_id)):
        raise Conflict("The technician has devices. Set active to false instead.")
    repo.delete(technician_id)