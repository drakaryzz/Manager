"""Temporary in-memory repositories. Replace with database repositories later."""


class InMemoryRepository:
    """Generic store: items are indexed by the attribute named in key_attr."""

    def __init__(self, key_attr: str = "id") -> None:
        self._key_attr = key_attr
        self._items: dict[str, object] = {}

    def add(self, item) -> None:
        self._items[getattr(item, self._key_attr)] = item

    def get(self, key: str):
        return self._items.get(key)

    def list_all(self) -> list:
        return list(self._items.values())


class InMemoryCompanyRepository:
    """A single company per installation."""

    def __init__(self) -> None:
        self._company = None

    def get(self):
        return self._company

    def save(self, company) -> None:
        self._company = company
