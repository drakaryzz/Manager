"""Evaluations: employee performance scored by criteria."""
from __future__ import annotations

from domain.errors import ValidationError

MIN_SCORE, MAX_SCORE = 1, 5


class Evaluation:
    def __init__(self, id, employee_id, period, scores, comments=""):
        if not isinstance(period, str) or not period.strip():
            raise ValidationError("The evaluation period is required (e.g. 2026-Q4).")
        if not isinstance(scores, dict) or len(scores) == 0:
            raise ValidationError("At least one criterion score is required.")
        for criterion, score in scores.items():
            if not isinstance(criterion, str) or not criterion.strip():
                raise ValidationError("Each criterion needs a name.")
            if isinstance(score, bool) or not isinstance(score, int) \
                    or not (MIN_SCORE <= score <= MAX_SCORE):
                raise ValidationError(f"Scores must be whole numbers from {MIN_SCORE} to {MAX_SCORE}.")
        self.id = id
        self.employee_id = employee_id
        self.period = period.strip()
        self.scores = dict(scores)
        self.comments = (comments or "").strip()

    @property
    def average(self) -> float:
        return round(sum(self.scores.values()) / len(self.scores), 2)

    @property
    def rating(self) -> str:
        avg = self.average
        if avg >= 4.5:
            return "excellent"
        if avg >= 3.5:
            return "good"
        if avg >= 2.5:
            return "satisfactory"
        return "needs improvement"
