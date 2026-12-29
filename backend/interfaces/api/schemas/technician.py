from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """Base schema: snake_case in Python, camelCase in JSON."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class TechnicianCreate(CamelModel):
    """Data the client sends to register a technician."""

    name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    specialty: Literal["electrical", "mechanical"]
    max_weekly_hours: int = Field(ge=1, le=168)
    active: bool = True


class TechnicianResponse(CamelModel):
    """Data the API returns about a technician."""

    id: int = Field(..., description="The unique identifier of the technician.")
    name: str = Field(..., description="The technician's first name.")
    last_name: str = Field(..., description="The technician's last name.")
    specialty: Literal["electrical", "mechanical"] = Field(
        ..., description="The technician's specialty."
    )
    max_weekly_hours: int = Field(
        ..., description="The maximum weekly hours the technician can work."
    )
    active: bool = Field(..., description="Whether the technician is currently active.")

class TechnicianUpdate(CamelModel):
    """Only the fields to change. The id cannot be modified."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    specialty: Literal["electrical", "mechanical"] | None = None
    max_weekly_hours: int | None = Field(default=None, ge=1, le=168)
    active: bool | None = None
