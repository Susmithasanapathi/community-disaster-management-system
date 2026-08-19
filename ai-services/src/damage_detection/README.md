# AI Damage Detection Service

This directory holds the OpenCV computer vision pipelines to analyze user-uploaded damage photographs during a natural disaster.

## Features

- **OpenCV Pipelines**: Performs Canny edge detection, HSV color space segmentation, and key contour analysis to identify damage characteristics (e.g., presence of fires, collapsed structures/rubble, and heavy flooding).
- **Damage Severity Estimation**: Uses visual cues to categorize damage levels (e.g. `LIGHT`, `MODERATE`, `SEVERE`) and tags reports in the Admin dashboard.
