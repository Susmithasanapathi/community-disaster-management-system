# AI Flood Risk Evaluation Service

This directory holds the machine learning classification pipelines used to evaluate real-time flood risk metrics.

## Features

- **Random Forest Model Adaptor**: A Python interface feeding metereological data (rainfall levels, humidity, temperature) and topographic inputs (elevation, slope, soil wetness) to a pre-trained Scikit-Learn classifier.
- **Risk Score Output**: Computes and returns localized flood probability scores to feed the main interactive alerts map interface.
