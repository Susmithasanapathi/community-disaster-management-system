# 🚨 Community Disaster Alert & Emergency Response System (CDARS)

A unified real-time disaster management and emergency response platform designed to bridge the gap between citizens, certified volunteers, and municipal command centers during critical weather crises.

---

## 📋 Table of Contents
1. [Problem Statement](#-problem-statement)
2. [Proposed Solution](#-proposed-solution)
3. [Core Features](#-core-features)
4. [User Roles & Permissions](#-user-roles--permissions)
5. [System Architecture](#-system-architecture)
6. [Technology Stack](#-technology-stack)
7. [Folder Structure](#-folder-structure)
8. [Installation & Setup](#-installation--setup)
9. [Environment Variables](#-environment-variables)
10. [Database Setup & Seeding](#-database-setup--seeding)
11. [AI & Computer Vision Engines](#-ai--computer-vision-engines)
12. [API Endpoints Directory](#-api-endpoints-directory)
13. [Testing Suite](#-testing-suite)
14. [Deployment Manual](#-deployment-manual)
15. [Future Scope](#-future-scope)
16. [Contributors](#-contributors)

---

## 🔍 Problem Statement
During natural hazards (cyclones, floods, earthquakes, landslides), delays in communication and resource misallocation cost lives. Key challenges include:
*   **Information Silos**: Citizens lack immediate access to verified shelter capacities and warning coordinates.
*   **Delayed Rescues**: Dispatchers cannot easily locate victims or match them with nearby, qualified volunteers.
*   **Unverified Personnel**: Rescuers self-deploying without background verification can cause logistical issues.
*   **Lack of Stress-Optimized Triggers**: Traditional emergency buttons require extensive typing which is difficult during crises.

---

## 💡 Proposed Solution
**CDARS** resolves these issues by delivering a unified, real-time command portal:
*   **Dynamic Spatial Map**: Real-time Leaflet overlays tracking shelters, facilities, and active disaster severity contours.
*   **Direct SOS Broadcasts**: One-tap category selectors transmitting GPS coordinates over WebSockets to nearby certified responders.
*   **Roster Auditing**: Administrative personnel registry to review volunteer credentials and verify them.
*   **Integrated AI Safety Assistants**: Conversational LLMs with access to real-time shelter statuses and local warning context.

---

## 🌟 Core Features

### 👤 Citizen Dashboard
*   **Emergency SOS Trigger**: A stress-optimized floating trigger prompting users with category presets (e.g., Medical, Flood Trap, Collapse) that records coordinates and updates contacts.
*   **Disaster Evacuation Map**: Real-time Leaflet tracker detailing warning bounds, nearest shelter capacities, and direction routes.
*   **AI Chatbot Assistant**: Conversational safety guides integrated with active database records to suggest local shelters.
*   **AI Flood Risk Evaluation**: Predictive decision-support model calculating local hazard levels.
*   **AI Damage Detection**: Photo uploader assessing damage ratings (Minor, Severe) using OpenCV texture analyses.

### 👥 Volunteer Portal
*   **Nearby Rescue Feeds**: Distance-sorted feeds displaying PENDING SOS locations in a custom radius.
*   **Availability Toggle**: Easy toggles to mark status as `AVAILABLE` or `BUSY` (automatically set to `BUSY` upon mission acceptance).
*   **Verification Gate Lock**: Overlay locks blocking unverified/rejected volunteers from accepting missions or retrieving coordinates.

### 🏢 Admin Command Center
*   **Command Metrics Deck**: Aggregated panels displaying active warnings, pending requests, and volunteer rosters.
*   **Visual Warning Drawer**: Map drawer to broadcast warning coordinates and radiuses by double-clicking on Leaflet layers.
*   **Personnel Registry Grid**: Directory of volunteers with approve/reject toggles.
*   **Roster Dispatch**: Manual dispatch tools to assign SOS cases to active volunteers.

---

## 🔑 User Roles & Permissions

| Role | Verification Required? | Permissions |
| :--- | :--- | :--- |
| **CITIZEN** | No | Trigger SOS, file missing reports, view shelters/active alerts, query AI chatbot/flood model, view general facilities. |
| **VOLUNTEER** | **Yes (Admin Approved)** | Retrieve nearby SOS coordinates, accept rescues, update mission status, view assigned tasks. *(Locked if status is PENDING/REJECTED)* |
| **ADMIN** | No | Create/Deactivate disaster warnings, manage shelters and capacities, verify volunteers, manually dispatch SOS calls. |

---

## 🏗️ System Architecture

```
                    COMMUNITY
               DISASTER ALERT SYSTEM
                         │
        ┌────────────────┼────────────────┐
        │                │                │
     CITIZEN          VOLUNTEER         ADMIN
        │                │                │
        ▼                ▼                ▼
     Alerts          SOS Requests      Alerts
     Maps            Rescue Tasks      Shelters
     Shelters        Location          Volunteers
     SOS             Status            Analytics
     Contacts                           Reports
        │
        └──────────────┬─────────────────┘
                       │
                       ▼
                  BACKEND API
                       │
          ┌────────────┼─────────────┐
          │            │             │
      PostgreSQL    AI Services   Notifications
          │            │             │
          │       ┌────┴────┐        │
          │       │         │        │
          │     Chatbot   Prediction │
          │                 │        │
          └─────────────────┴────────┘
```

```mermaid
graph TD
    Citizen[Citizen Client] -->|POST /api/sos| API[FastAPI Backend]
    API -->|Broadcast WebSocket| NotificationManager[WebSocket Server]
    NotificationManager -->|Push Live Feed| Admin[Admin Dashboard]
    NotificationManager -->|Push Live Feed| Volunteer[Volunteer Client]
    
    API -->|Write Database| DB[(SQLite / PostgreSQL)]
    API -->|Image bytes| OpenCV[OpenCV CV Analyzer]
    API -->|Input vector| SKLearn[Scikit-Learn Classifier]
    API -->|Query context| LLM[Gemini 2.5 Flash]
    
    Admin -->|POST /api/admin/.../verify| API
    Volunteer -->|POST /api/sos/.../accept| API
```

---

## 🛠️ Technology Stack
*   **Frontend**: React (Vite), Tailwind CSS v4, React Router Dom, Axios, Leaflet.
*   **Backend**: Python, FastAPI, SQLAlchemy ORM, Uvicorn, SQLite (local dev), PostgreSQL (prod).
*   **Machine Learning & CV**: Scikit-Learn, OpenCV, NumPy.
*   **AI conversational engine**: Google Gemini API (`google-genai`).

---

## 📂 Folder Structure

```
Community-Disaster-Alert-System/
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components (Map wrappers, navigation)
│   │   ├── context/         # Auth and WebSockets states
│   │   ├── pages/           # Pages (Citizen, Volunteer, Admin dashboards)
│   │   └── services/        # Axios API clients
│   └── package.json         # Dependencies (Leaflet, Tailwind)
│
├── backend/
│   ├── app/
│   │   ├── ai/              # AI chatbot, flood predictor, CV damage parser
│   │   ├── models/          # SQLAlchemy Database Entities
│   │   ├── routes/          # REST Endpoint Routers (Auth, SOS, Admin)
│   │   ├── schemas/         # Pydantic validation schemas
│   │   └── security.py      # JWT Auth and Role Authorization Gates
│   ├── requirements.txt     # Python libraries (FastAPI, Scikit-Learn)
│   └── disaster_alert.db    # Auto-generated database file
│
├── database/
│   └── seed.sql             # Mock data seeds (Relief centers, shelters)
└── docs/                    # Technical specifications
```

---

## 🚀 Installation & Setup

### 1. Prerequisites
Install:
*   [Node.js](https://nodejs.org/) (v18+)
*   [Python](https://www.python.org/) (v3.9+)

### 2. Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Install python packages:
    ```bash
    pip install -r requirements.txt
    ```
3.  Configure your environment variables (see `.env` guidelines below).
4.  Launch the FastAPI server:
    ```bash
    uvicorn app.main:app --reload
    ```
    *   The API server will run on `http://localhost:8000`.
    *   Swagger documentation is available at `http://localhost:8000/docs`.

### 3. Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install node modules:
    ```bash
    npm install
    ```
3.  Launch the Vite development server:
    ```bash
    npm run dev
    ```
    *   The client dashboard runs on `http://localhost:5173`.

---

## 🔑 Environment Variables
Create a file named `.env` in the `backend/` root directory:

```env
# Database Configuration URL (SQLite fallback)
DATABASE_URL=sqlite:///./disaster_alert.db

# JWT Access Token Configuration
JWT_SECRET_KEY=your_4544d6db53dfc463ef07a9775f0f3532cf2b704cd07849e7b
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# AI Conversational Engine Config (Google Gemini 2.5 Flash)
GEMINI_API_KEY=your_google_gemini_api_key_here
```

---

## 💾 Database Setup & Seeding
On initial startup, `app.database.init_db()` automatically:
1.  Generates the database tables structure (`disaster_alert.db`).
2.  Seeds the database with hospitals, police stations, safe shelters, and a default Admin login.

To manually reseed or wipe the database:
1.  Delete the local database file `backend/disaster_alert.db`.
2.  Restart the FastAPI server (it will automatically seed a fresh file).

**Default Credentials for Testing:**
*   **Admin Login**: `admin@disasteralert.com` / `admin123`
*   **Citizen Login**: `citizen@disasteralert.com` / `citizen123`

---

## 🧠 AI & Computer Vision Engines

### 💬 Chatbot Assistant (`google-genai`)
Calls the Gemini API using `gemini-2.5-flash` with system prompts. It injects active database shelters and disaster warnings context directly into the prompt.
*Fallback: If the API key is missing or fails, it falls back to a database-integrated local safety rules engine.*

### 🌊 Flood Risk Evaluator (`scikit-learn`)
Random Forest Classifier trained on 2,500 meteorological and historical records. Takes `rainfall`, `river_level`, `temperature`, `humidity`, and `historical_flood` parameters to predict `LOW`, `MEDIUM`, or `HIGH` risk levels.

### 📸 Damage Assessment (`opencv-python`)
OpenCV image processing. Performs Canny Edge detection (structural density) and HSV color range isolation (fire/flame spectrums and muddy/flood colors) to classify uploaded damage photos.

---

## 📂 API Endpoints Directory

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | All | Register citizen or volunteer profiles |
| **POST** | `/api/auth/login` | All | Authenticate and obtain JWT token |
| **GET** | `/api/auth/me` | All | Fetch active user credentials |
| **POST** | `/api/alerts` | ADMIN | Declare emergency warning parameters |
| **GET** | `/api/alerts` | All | List active disaster alert warning regions |
| **POST** | `/api/sos` | CITIZEN | Trigger SOS and dispatch coordinates |
| **GET** | `/api/sos/nearby` | APPROVED VOLUNTEER | Distance-sorted scan of pending rescues |
| **POST** | `/api/sos/{id}/accept` | APPROVED VOLUNTEER | Accept a rescue task assignment |
| **POST** | `/api/sos/{id}/status` | ADMIN, VOLUNTEER | Update mission status (e.g. RESCUED) |
| **POST** | `/api/admin/volunteers/{id}/verify`| ADMIN | Approve or reject volunteer applications |
| **POST** | `/api/ai/flood-risk` | All | Retrieve flood classification prediction |
| **POST** | `/api/ai/chatbot` | All | Query Gemini emergency safety advice |

---

## 🧪 Testing Suite
 programmatic validation scripts are located in `backend/` or `scratch/`:

*   **Run Volunteer Gates Test**:
    ```bash
    python scratch/test_volunteer_management.py
    ```
*   **Run Chatbot Context Integrations Test**:
    ```bash
    python scratch/test_chatbot.py
    ```
*   **Run Flood Model Predictions Test**:
    ```bash
    python scratch/test_flood_risk.py
    ```
*   **Run Scenario-Based E2E Test (Kakinada Cyclone Simulation)**:
    ```bash
    python scratch/test_cyclone_scenario.py
    ```
*   **Run Master QA Inspection**:
    ```bash
    python scratch/master_qa_inspector.py
    ```

---

## ☁️ Deployment Manual

### 🐳 Docker Backend (Render)
1.  Deploy a **Web Service** on Render.
2.  Choose **Docker** as the builder runtime.
3.  Add the environment keys: `DATABASE_URL` (PostgreSQL), `JWT_SECRET_KEY`, and `GEMINI_API_KEY`.

### 🎨 React Client (Vercel)
1.  Import your frontend directory.
2.  Add variables: `VITE_API_URL` (Backend URL) and `VITE_WS_URL` (WebSockets URL).
3.  Configure **Output Directory** to `dist`.

---

## 🔮 Future Scope
*   **Direct SMS Dispatch**: Twilio alerts for offline communications.
*   **Drone Integration**: Automated route planning for food drops in flooded areas.
*   **Wearable Sync**: Wearable sensor monitoring to trigger SOS alerts automatically based on heart rates.

---

## 👥 Contributors
*   **Antigravity QA & Engineering Team**
*   **Community Emergency Preparedness Coalition**
#   c o m m u n i t y - d i s a s t e r - m a n a g e m e n t - s y s t e m  
 