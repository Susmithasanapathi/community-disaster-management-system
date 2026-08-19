# Backend Integration Tests

This folder holds integration tests verifying interaction between multiple application layers, such as router endpoints, database operations, and live WebSockets.

## Test Targets

- **User Authentication Flow**: Integration between `/auth/register`, database record insertion, password verification, and `/auth/login`.
- **SOS Broadcast Cycle**: End-to-end testing of GPS SOS broadcasts, database trigger verification, and simulated WebSocket notifications to nearby volunteers.
- **Admin Command Actions**: Warning broadcasts mapping coordinates and shelter occupancy updates.

Run tests using:
```bash
pytest backend/tests/integration
```
