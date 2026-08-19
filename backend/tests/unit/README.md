# Backend Unit Tests

This folder holds unit tests verifying the correct functionality of individual, isolated logic blocks.

## Test Targets

- **Security utilities**: Password hashing, JWT token creation, token expiration checking.
- **Service functions**: Rescue dispatch mapping, shelter distance calculations, coordinates parser.
- **Schemas validation**: Validating model constraints (e.g. correct format of email addresses or coordinates).

Run tests using:
```bash
pytest backend/tests/unit
```
