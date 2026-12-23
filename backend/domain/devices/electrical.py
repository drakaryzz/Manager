from domain.devices.device import Device, MAX_CONSUMPTION, _is_number
from domain.errors import ValidationError


class ElectricalDevice(Device):
    type = "electrical"
    label = "Electrical"

    # Equipo eléctrico
    def __init__(self, id, hours_per_day, initial_cost_price, consumption_kw_h, **workshop_data):
        super().__init__(id, hours_per_day, initial_cost_price, **workshop_data)
        if not _is_number(consumption_kw_h) or not (0 <= consumption_kw_h <= MAX_CONSUMPTION):
            raise ValidationError(f"Consumption Kw/h must be between 0 and {MAX_CONSUMPTION}.")
        self._consumption = float(consumption_kw_h)

    @property
    def consumption_kw_h(self) -> float:
        return self._consumption

    def calculate_final_price(self, hourly_rate: float) -> float:
        # initial cost + 6% of (total hours * consumption); the rate is not involved
        return self.initial_cost_price + 0.06 * self.total_hours() * self._consumption

    def details(self) -> str:
        return f"Consumption {self._consumption} Kw/h"