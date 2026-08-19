# Database Migration Versions

This directory contains Alembic migration scripts tracking backend database schema changes (SQLAlchemy models) over time.

## Usage

Each file in this folder represents an incremental schema change:
- Run `alembic revision --autogenerate -m "description"` to generate a new migration version.
- Run `alembic upgrade head` to apply all migrations up to the latest version.
- Run `alembic downgrade -1` to roll back the latest database modification.
