from domain.devices.device import Device, CLASSIFICATIONS
from domain.errors import ValidationError


class MechanicalDevice(Device):
    type = "mechanical"
    label = "Mechanical"

    def __init__(self, id, hours_per_day, initial_cost_price, classification, **workshop_data):
        super().__init__(id, hours_per_day, initial_cost_price, **workshop_data)
        self.classification = classification  # goes through the setter (validates)

    @property
    def classification(self) -> str:
        return self._classification

    @classification.setter
    def classification(self, value) -> None:
        if not isinstance(value, str) or value.strip().upper() not in CLASSIFICATIONS:
            raise ValidationError("Classification must be A, B, or C.")
        self._classification = value.strip().upper()

    def calculate_final_price(self, hourly_rate: float) -> float:
        # initial cost + 5% of (total hours * hourly rate)
        return self.initial_cost_price + 0.05 * self.total_hours() * hourly_rate

    def details(self) -> str:
        return f"Classification {self._classification}"