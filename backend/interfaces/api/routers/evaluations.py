from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from domain.evaluations.evaluation import Evaluation
from interfaces.api.dependencies import get_employee_repository, get_evaluation_repository
from interfaces.api.schemas.evaluations import EvaluationCreate, EvaluationOut

router = APIRouter()


def _to_out(e: Evaluation) -> EvaluationOut:
    return EvaluationOut(id=e.id, employee_id=e.employee_id, period=e.period, scores=e.scores,
                         comments=e.comments, average=e.average, rating=e.rating)


@router.post("", response_model=EvaluationOut, status_code=status.HTTP_201_CREATED)
def create_evaluation(payload: EvaluationCreate,
                      repo=Depends(get_evaluation_repository),
                      employees=Depends(get_employee_repository)):
    if employees.get(payload.employee_id) is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    evaluation = Evaluation(uuid4().hex, payload.employee_id, payload.period,
                            payload.scores, payload.comments)
    repo.add(evaluation)
    return _to_out(evaluation)


@router.get("", response_model=list[EvaluationOut])
def list_evaluations(employee_id: Optional[str] = None, repo=Depends(get_evaluation_repository)):
    items = repo.list_all()
    if employee_id is not None:
        items = [e for e in items if e.employee_id == employee_id]
    return [_to_out(e) for e in items]


@router.get("/{evaluation_id}", response_model=EvaluationOut)
def get_evaluation(evaluation_id: str, repo=Depends(get_evaluation_repository)):
    evaluation = repo.get(evaluation_id)
    if evaluation is None:
        raise HTTPException(status_code=404, detail="Evaluation not found")
    return _to_out(evaluation)
