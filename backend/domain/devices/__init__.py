def __init__(self, id, hours_per_day, initial_cost_price, technician_id,
             status="under_review", intake_date=None, delivery_date=None):
    self._id = _validate_id(id)
    self._hours_per_day = _validate_hours(hours_per_day)
    self._initial_cost_price = _validate_price(initial_cost_price)
    self._technician_id = _validate_technician_id(technician_id)
    self._status = _validate_status(status)
    # Si no se indica la fecha de ingreso, es hoy
    self._intake_date = _validate_date(intake_date or date.today(), "intake date")
    self._delivery_date = None
    if delivery_date is not None:
        self._delivery_date = _validate_date(delivery_date, "delivery date")
        if self._delivery_date < self._intake_date:
            raise ValidationError("The delivery date cannot be before the intake date.")