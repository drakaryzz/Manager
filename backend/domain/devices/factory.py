from backend.domain.devices.device import Device
from backend.domain.devices.electrical import ElectricalDevice
from backend.domain.devices.mechanical import MechanicalDevice
from backend.domain.errors import ValidationError


def create_device(device_type, id, hours_per_day, initial_cost_price,
                  classification=None, consumption_kw_h=None) -> Device:
    """Factory: chooses the class based on the type."""
    device_type = str(device_type).strip().lower()
    if device_type == "mechanical":
        if classification is None:
            raise ValidationError("Classification is mandatory for mechanical devices.")
        return MechanicalDevice(id, hours_per_day, initial_cost_price, classification)
    if device_type == "electrical":
        if consumption_kw_h is None:
            raise ValidationError("Consumption Kw/h is mandatory for electrical devices.")
        return ElectricalDevice(id, hours_per_day, initial_cost_price, consumption_kw_h)
    raise ValidationError("Type must be 'mechanical' or 'electrical'.")