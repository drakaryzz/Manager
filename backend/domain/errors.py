class DomainError(Exception):
    """Base class for all business errors."""


class ValidationError(DomainError):
    """Invalid data (ID, price, hours, classification...)."""


class Conflict(DomainError):
    """The item already exists."""


class NotFound(DomainError):
    """The item does not exist."""


class AuthenticationError(DomainError):
    """Wrong username or password, or account locked."""