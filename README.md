# Manager

**English** | [Español](README.es.md)

A lightweight management app for small businesses and institutions.

Manager starts as a web app for a repair workshop (tracking the electrical and
mechanical equipment that comes in) and is designed to grow, step by step, into
a simple all-in-one tool for small organizations: records, tasks, activities,
work plans and basic accounting. Think of it as a small, focused alternative to
tools like Odoo, without the size and complexity.

> **Status:** early development. The domain layer works and is tested from the
> terminal; the API and persistence are in progress.

## Goals

- Simple to install and run, including in offline or low-resource environments.
- Modular: each area (workshop, users, accounting, tasks...) is an independent module.
- Clean architecture: business rules do not depend on the framework or the database.

## Current features

- Equipment management (mechanical and electrical) with validation and price calculation
- Workshop with an equipment collection and total price
- Users with hashed passwords and login lockout after failed attempts

## Planned

See the [Roadmap](https://github.com/OWNER/REPO/projects) and the open
[milestones](https://github.com/OWNER/REPO/milestones).

## Project structure

```
backend/
  domain/           Business rules (devices, users, workshop, errors)
  app/              Use cases / services
  infrastructure/   Persistence and security
  interfaces/api/   HTTP API (routers, dependencies)
frontend/           Web client
```

## Running the tests (terminal)

From the repository root:

```bash
python cli.py          # automatic smoke test
python cli.py --menu   # interactive menu
```

## Branches

- `main`: stable
- `Test`: current development

## Contributing

Backend and frontend are developed separately. Open an issue before starting
a new module, and keep code, comments and messages in English.

## License

To be defined.
