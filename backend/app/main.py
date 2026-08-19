import os
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from typing import Optional

from app.database import init_db
from app.services.notifications import notification_manager
from app.routes import auth, alerts, shelters, sos, missing, ai, admin

app = FastAPI(
    title="Community Disaster Alert System API",
    description="Backend API services for real-time disaster alerts, volunteer dispatching, and emergency AI coordination.",
    version="1.0.0"
)

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database schema and seeds on startup
@app.on_event("startup")
def on_startup():
    print("Starting Community Disaster Alert System Backend...")
    # Ensure static directories exist
    os.makedirs(os.path.join("static", "uploads", "missing"), exist_ok=True)
    os.makedirs(os.path.join("static", "uploads", "damage"), exist_ok=True)
    
    # Init DB
    init_db()

# Mount Static Files for file uploads (serve missing persons photos & damage images)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Register API Routers
app.include_router(auth.router)
app.include_router(alerts.router)
app.include_router(shelters.router)
app.include_router(sos.router)
app.include_router(missing.router)
app.include_router(ai.router)
app.include_router(admin.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Community Disaster Alert System API",
        "documentation": "/docs"
    }

# Real-time WebSocket Gateway
@app.websocket("/api/ws")
@app.websocket("/api/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: Optional[str] = None):
    """
    WebSocket endpoint for clients (Citizens, Volunteers) to listen 
    for real-time disaster alerts and SOS rescue updates.
    """
    await notification_manager.connect(websocket, user_id)
    try:
        while True:
            # Listen for client messages (mostly used to keep the connection alive)
            data = await websocket.receive_text()
            # Echo or process if needed, currently just logging
            # print(f"Received WS message from {user_id}: {data}")
    except WebSocketDisconnect:
        notification_manager.disconnect(websocket, user_id)
    except Exception as e:
        print(f"WebSocket error on user {user_id}: {e}")
        notification_manager.disconnect(websocket, user_id)
