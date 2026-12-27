from datetime import date
from typing import Any

import pytest

from domain.devices.factory import create_device
from domain.errors import ValidationError


def make_device(**overrides):
    data: dict[str, Any] = dict(device_type="mechanical", id="ABC12345", hours_per_day=[8, 6, 7],
                initial_cost_price=500, classification="A",
                technician_id="T001", intake_date=date(2026, 12, 1))
    data.update(overrides)
    return create_device(**data)


def test_advance_one_step():
    device = make_device()
    device.change_status("in_repair")
    assert device.status == "in_repair"


def test_cannot_skip_a_status():
    device = make_device()
    with pytest.raises(ValidationError):
        device.change_status("ready_for_pickup")
    assert device.status == "under_review"  # nothing changed


def test_cannot_go_back():
    device = make_device(status="in_repair")
    with pytest.raises(ValidationError):
        device.change_status("under_review")
    assert device.status == "in_repair"


def test_cannot_repeat_the_same_status():
    device = make_device(status="in_repair")
    with pytest.raises(ValidationError):
        device.change_status("in_repair")


def test_delivered_without_date_is_rejected():
    device = make_device(status="ready_for_pickup")
    with pytest.raises(ValidationError):
        device.change_status("delivered")
    assert device.status == "ready_for_pickup"
    assert device.delivery_date is None


def test_delivered_with_valid_date():
    device = make_device(status="ready_for_pickup")
    device.change_status("delivered", date(2026, 12, 5))
    assert device.status == "delivered"
    assert device.delivery_date == date(2026, 12, 5)


def test_delivery_date_before_intake_is_rejected():
    device = make_device(status="ready_for_pickup")
    with pytest.raises(ValidationError):
        device.change_status("delivered", date(2026, 11, 1))
    assert device.status == "ready_for_pickup"


def test_delivery_date_only_allowed_when_delivering():
    device = make_device()
    with pytest.raises(ValidationError):
        device.change_status("in_repair", date(2026, 12, 5))
    assert device.status == "under_review"


def test_delivered_device_cannot_advance():
    device = make_device(status="delivered", delivery_date=date(2026, 12, 5))
    with pytest.raises(ValidationError):
        device.change_status("delivered", date(2026, 12, 6))