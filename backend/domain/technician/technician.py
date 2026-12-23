from dataclasses import dataclass
from typing import ClassVar

from domain.errors import ValidationError


@dataclass
class Technician:
    """Un técnico del taller."""

    VALID_SPECIALTIES: ClassVar[tuple[str, ...]] = ("electrical", "mechanical")
    HOURS_IN_A_WEEK: ClassVar[int] = 168

    name: str
    last_name: str
    specialty: str
    max_weekly_hours: int
    active: bool = True
    id: int | None = None  # lo asigna la base de datos

    def __post_init__(self) -> None:
        if not self.name.strip():
            raise ValidationError("Name is required")
        if not self.last_name.strip():
            raise ValidationError("Last name is required")
        if self.specialty not in self.VALID_SPECIALTIES:
            raise ValidationError("Specialty must be electrical or mechanical")
        if not 1 <= self.max_weekly_hours <= self.HOURS_IN_A_WEEK:
            raise ValidationError("Max weekly hours must be between 1 and 168")