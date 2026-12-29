import re
from dataclasses import replace

from fastapi import APIRouter, Depends, HTTPException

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


def _get_or_404(repo, technician_id):
    technician = repo.get(technician_id)
    if technician is None:
        raise HTTPException(status_code=404, detail="Technician not found")
    return technician


def _refers_to(device_technician_id, technician_id):
    # Devices store the id as text: the frontend sends "TEC00001" for technician 1
    match = re.fullmatch(r"(?:TEC-?)?(\d+)", device_technician_id, re.IGNORECASE)
    return match is not None and int(match.group(1)) == technician_id


@router.patch("/{technician_id}", response_model=TechnicianResponse,
              dependencies=[Depends(require_admin)])
def update_technician(technician_id: int, data: TechnicianUpdate,
                      repo=Depends(get_technician_repository)):
    current = _get_or_404(repo, technician_id)
    # replace() builds a new Technician, so the domain rules run again
    updated = replace(current, **data.model_dump(exclude_none=True))
    repo.update(updated)
    return updated


@router.delete("/{technician_id}", status_code=204,
               dependencies=[Depends(require_admin)])
def delete_technician(technician_id: int,
                      repo=Depends(get_technician_repository),
                      devices=Depends(get_device_repository)):
    _get_or_404(repo, technician_id)
    if any(_refers_to(d.technician_id, technician_id) for d in devices.list_all()):
        raise HTTPException(status_code=409,
                            detail="Cannot delete technician with assigned devices.")
    repo.delete(technician_id)