# AI Services Tests

This directory contains automated unit and integration tests specifically targeting our prediction pipelines and computer vision routines.

## Scope

- **Prediction Accuracy Checks**: Ensuring the Random Forest classifier yields expected probability bounds for extreme mock inputs (e.g. 100% humidity and heavy rainfall).
- **CV Pipeline Integrity**: Testing OpenCV processing blocks against reference test images of fire/floods/rubble to verify edge/contour results.
- **Mock Gemini Tests**: Simulating chatbot responses to test error-handling boundaries and verification of fallback behavior when key APIs are offline.
