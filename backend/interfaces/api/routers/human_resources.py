from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from domain.human_resources.employee import Employee
from interfaces.api.dependencies import get_employee_repository
from interfaces.api.schemas.human_resources import EmployeeCreate, EmployeeOut

router = APIRouter()


def _to_out(e: Employee) -> EmployeeOut:
    return EmployeeOut(id=e.id, full_name=e.full_name, position=e.position,
                       department=e.department, hire_date=e.hire_date,
                       monthly_salary=e.monthly_salary, active=e.active)


def _get_or_404(employee_id: str, repo) -> Employee:
    employee = repo.get(employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("/employees", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def create_employee(payload: EmployeeCreate, repo=Depends(get_employee_repository)):
    employee = Employee(uuid4().hex, payload.full_name, payload.position,
                        payload.department, payload.hire_date, payload.monthly_salary)
    repo.add(employee)
    return _to_out(employee)


@router.get("/employees", response_model=list[EmployeeOut])
def list_employees(repo=Depends(get_employee_repository)):
    return [_to_out(e) for e in repo.list_all()]


@router.get("/employees/{employee_id}", response_model=EmployeeOut)
def get_employee(employee_id: str, repo=Depends(get_employee_repository)):
    return _to_out(_get_or_404(employee_id, repo))


@router.post("/employees/{employee_id}/deactivate", response_model=EmployeeOut)
def deactivate_employee(employee_id: str, repo=Depends(get_employee_repository)):
    employee = _get_or_404(employee_id, repo)
    employee.deactivate()
    return _to_out(employee)
