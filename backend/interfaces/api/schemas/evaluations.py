from pydantic import BaseModel


class EvaluationCreate(BaseModel):
    employee_id: str
    period: str                # e.g. "2026-Q4"
    scores: dict[str, int]     # criterion -> score from 1 to 5
    comments: str = ""


class EvaluationOut(BaseModel):
    id: str
    employee_id: str
    period: str
    scores: dict[str, int]
    comments: str
    average: float
    rating: str
