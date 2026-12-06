"""Work plans: a period with a list of tasks and their progress."""
from __future__ import annotations

from datetime import date

from domain.errors import ValidationError


class Task:
    def __init__(self, description, responsible_id=None):
        if not isinstance(description, str) or not description.strip():
            raise ValidationError("The task description is required.")
        self.description = description.strip()
        self.responsible_id = responsible_id
        self.done = False


class WorkPlan:
    def __init__(self, id, title, start_date, end_date, tasks):
        if not isinstance(title, str) or not title.strip():
            raise ValidationError("The plan title is required.")
        if not isinstance(start_date, date) or not isinstance(end_date, date):
            raise ValidationError("The plan dates are not valid.")
        if end_date < start_date:
            raise ValidationError("The end date cannot be before the start date.")
        if not isinstance(tasks, (list, tuple)) or len(tasks) == 0:
            raise ValidationError("A work plan needs at least one task.")
        self.id = id
        self.title = title.strip()
        self.start_date = start_date
        self.end_date = end_date
        self.tasks = list(tasks)

    def complete_task(self, index: int) -> None:
        if not (0 <= index < len(self.tasks)):
            raise ValidationError("That task does not exist in the plan.")
        self.tasks[index].done = True

    @property
    def progress_percent(self) -> float:
        done = sum(1 for t in self.tasks if t.done)
        return round(done / len(self.tasks) * 100, 1)
