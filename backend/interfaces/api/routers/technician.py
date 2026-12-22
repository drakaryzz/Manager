from fastapi import APIRouter, Depends, HTTPException

from domain.technician.technician import Technician
from interfaces.api.dependencies import (
    get_current_user,
    get_technician_repository,
    require_admin,
)
from interfaces.api.schemas.technician import TechnicianCreate, TechnicianResponse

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