FROM python:3.10-slim

WORKDIR /app

# Install system dependencies required for OpenCV in a headless Docker environment
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy and install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend codebase
COPY . .

# Expose default port
EXPOSE 8000

# Run the server. Uvicorn will dynamically bind to Render's $PORT env variable.
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
