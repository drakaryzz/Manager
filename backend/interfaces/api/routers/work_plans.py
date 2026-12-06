from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from domain.errors import ValidationError
from domain.work_plans.plan import Task, WorkPlan
from interfaces.api.dependencies import get_employee_repository, get_work_plan_repository
from interfaces.api.schemas.work_plans import TaskOut, WorkPlanCreate, WorkPlanOut

router = APIRouter()


def _to_out(p: WorkPlan) -> WorkPlanOut:
    return WorkPlanOut(
        id=p.id, title=p.title, start_date=p.start_date, end_date=p.end_date,
        progress_percent=p.progress_percent,
        tasks=[TaskOut(description=t.description, responsible_id=t.responsible_id, done=t.done)
               for t in p.tasks])


def _get_or_404(plan_id: str, repo) -> WorkPlan:
    plan = repo.get(plan_id)
    if plan is None:
        raise HTTPException(status_code=404, detail="Work plan not found")
    return plan


@router.post("", response_model=WorkPlanOut, status_code=status.HTTP_201_CREATED)
def create_work_plan(payload: WorkPlanCreate,
                     repo=Depends(get_work_plan_repository),
                     employees=Depends(get_employee_repository)):
    tasks = []
    for item in payload.tasks:
        if item.responsible_id is not None and employees.get(item.responsible_id) is None:
            raise ValidationError(f"Unknown employee: {item.responsible_id}.")
        tasks.append(Task(item.description, item.responsible_id))
    plan = WorkPlan(uuid4().hex, payload.title, payload.start_date, payload.end_date, tasks)
    repo.add(plan)
    return _to_out(plan)


@router.get("", response_model=list[WorkPlanOut])
def list_work_plans(repo=Depends(get_work_plan_repository)):
    return [_to_out(p) for p in repo.list_all()]


@router.get("/{plan_id}", response_model=WorkPlanOut)
def get_work_plan(plan_id: str, repo=Depends(get_work_plan_repository)):
    return _to_out(_get_or_404(plan_id, repo))


@router.post("/{plan_id}/tasks/{index}/complete", response_model=WorkPlanOut)
def complete_task(plan_id: str, index: int, repo=Depends(get_work_plan_repository)):
    plan = _get_or_404(plan_id, repo)
    plan.complete_task(index)
    return _to_out(plan)
