from typing import List, Dict
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        # Maps user_id -> List of active WebSockets (to support multiple tabs)
        self.active_connections: Dict[str, List[WebSocket]] = {}
        # List of anonymous/all connections for generic broadcasts
        self.all_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket, user_id: str = None):
        await websocket.accept()
        self.all_connections.append(websocket)
        if user_id:
            if user_id not in self.active_connections:
                self.active_connections[user_id] = []
            self.active_connections[user_id].append(websocket)
            print(f"User {user_id} connected. Active connections: {len(self.active_connections[user_id])}")
        else:
            print("Anonymous client connected.")

    def disconnect(self, websocket: WebSocket, user_id: str = None):
        if websocket in self.all_connections:
            self.all_connections.remove(websocket)
        if user_id and user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
            print(f"User {user_id} disconnected.")

    async def send_personal_message(self, message: dict, user_id: str):
        """Sends a JSON message to a specific user (all their active tabs)."""
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    # Connection might be dead, handled during disconnect
                    pass

    async def broadcast(self, message: dict):
        """Broadcasts a JSON message to all connected clients."""
        print(f"Broadcasting message: {message}")
        # Iterate over copy of list to prevent modification issues
        for connection in list(self.all_connections):
            try:
                await connection.send_json(message)
            except Exception:
                if connection in self.all_connections:
                    self.all_connections.remove(connection)

    async def notify_new_alert(self, alert_data: dict):
        """Broadcasts a disaster alert to everyone."""
        payload = {
            "type": "DISASTER_ALERT",
            "data": alert_data
        }
        await self.broadcast(payload)
        
        # In a real-world scenario, you would trigger FCM push notification here:
        # trigger_fcm_push(title=alert_data["title"], body=alert_data["description"])

    async def notify_new_sos(self, sos_data: dict):
        """Broadcasts an SOS notification to all active volunteers."""
        payload = {
            "type": "NEW_SOS",
            "data": sos_data
        }
        # Simulate SMS/email notification to the citizen's pre-configured emergency contacts
        print(f"[EMERGENCY SMS DISPATCH] Alerting emergency contacts for {sos_data['citizen_name']} ({sos_data['citizen_phone']}): 'EMERGENCY! I have triggered an SOS alert at location lat: {sos_data['latitude']}, lon: {sos_data['longitude']}. Requesting immediate help!'")
        
        # In our system, volunteers will filter SOS requests client-side by distance, 
        # or we could filter here. Let's broadcast to all clients; frontend will display based on role.
        await self.broadcast(payload)

    async def notify_sos_accepted(self, user_id: str, sos_data: dict):
        """Notifies the citizen that a volunteer has accepted their SOS."""
        payload = {
            "type": "SOS_ACCEPTED",
            "data": sos_data
        }
        await self.send_personal_message(payload, user_id)

# Singleton manager instance
notification_manager = ConnectionManager()
