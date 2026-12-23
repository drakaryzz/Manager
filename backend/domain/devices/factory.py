from domain.devices.device import Device
from domain.devices.electrical import ElectricalDevice
from domain.devices.mechanical import MechanicalDevice
from domain.errors import ValidationError


def create_device(device_type, id, hours_per_day, initial_cost_price,
                  classification=None, consumption_kw_h=None, *, technician_id,
                  status="under_review", intake_date=None, delivery_date=None) -> Device:
    """Fábrica: elige la clase según el tipo."""
    # Datos del taller que comparten los dos tipos de equipo
    workshop_data = dict(technician_id=technician_id, status=status,
                         intake_date=intake_date, delivery_date=delivery_date)
    device_type = str(device_type).strip().lower()
    if device_type == "mechanical":
        if classification is None:
            raise ValidationError("Classification is mandatory for mechanical devices.")
        return MechanicalDevice(id, hours_per_day, initial_cost_price, classification, **workshop_data)
    if device_type == "electrical":
        if consumption_kw_h is None:
            raise ValidationError("Consumption Kw/h is mandatory for electrical devices.")
        return ElectricalDevice(id, hours_per_day, initial_cost_price, consumption_kw_h, **workshop_data)
    raise ValidationError("Type must be 'mechanical' or 'electrical'.")