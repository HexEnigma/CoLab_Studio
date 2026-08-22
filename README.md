# CoLab Studio

A real-time collaborative spatial environment and system-design workspace. Developed to provide software engineering teams and researchers with a unified platform for mapping database schemas, maintaining live documentation, and synchronizing architectural decisions through WebSockets.

---

## 📸 System Interface

![Landing Page Placeholder](screenshots/landing-page.png)
*Landing page interface.*

![Dashboard Placeholder](screenshots/dashboard.png)
*Main dashboard and workspace overview.*

![Editor Placeholder](screenshots/workspace-editor.png)
*Real-time workspace editor and schema designer.*![alt text](image.png)

![Activity Ledger Placeholder](screenshots/activity-ledger.png)
*Global activity ledger and system notifications.*

---

## ✨ Key Features

### Frontend Architecture

* **Real-Time State Management:** Utilizes Zustand for lightweight, persistent client-side session management.
* **Interactive Workspaces:** Dynamic routing and layouts for isolated project environments.
* **Global Notification Engine:** Real-time alert system with `localStorage` memory to persist unread states, complete with a manual "Mark all as read" capability.
* **Responsive Design System:** Fully custom UI built with Tailwind CSS, utilizing glassmorphic components, Framer Motion for physics-based animations, and Lucide React for iconography.
* **Live Team Communication:** Real-time workspace communication with persistent text chat for accessing previous messages and live voice channels that allow teammates to communicate instantly while working together.

### Backend & Collaboration Engine

* **WebSocket Synchronization:** Powered by Django Channels to broadcast instant updates for chat messages, schema modifications, and documentation edits across all connected clients.
* **Role-Based Access Control (RBAC):** Strict permission enforcement at the database level, ensuring isolated clearance tiers (Owner, Editor, Viewer) for workspace members.
* **Immutable Activity Ledger:** Automated backend tracking of critical events (workspace initialization, personnel changes, schema updates) to generate a permanent audit trail.
* **Secure Authentication Flow:** JWT-based session handling via SimpleJWT.
* **SMTP System Override:** A robust 3-step password recovery engine utilizing temporary memory caching and secure email dispatch for authorization codes.

---

## 🛠️ Technology Stack

| Domain             | Technologies                                                 |
| :----------------- | :----------------------------------------------------------- |
| **Frontend**       | React, Vite, Tailwind CSS, Framer Motion, Zustand            |
| **Backend**        | Python, Django, Django REST Framework (DRF), Django Channels |
| **Database**       | SQLite (Development) / PostgreSQL (Production ready)         |
| **Authentication** | JSON Web Tokens (SimpleJWT)                                  |

---

## 🚀 Local Development Setup

To run CoLab Studio locally, you will need to spin up both the Django backend and the Vite frontend environments.

### 1. Clone the Repository

```bash
git clone https://github.com/HexEnigma/CoLab_Studio.git
cd CoLab_Studio
```

### 2. Backend Configuration

Create and activate a Python virtual environment, then install the dependencies.

```bash
# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\Activate.ps1

# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Environment Variables

Create a `.env` file in the root directory (alongside `manage.py`) to handle secure keys and SMTP credentials for the password reset functionality:

```env
DEBUG=True
SECRET_KEY=your_secure_django_secret_key
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your_email@gmail.com
EMAIL_HOST_PASSWORD=your_google_app_password
DEFAULT_FROM_EMAIL=your_email@gmail.com
```

### 4. Database Initialization

Run the Django migrations to construct the database schema and activity ledger tables.

```bash
python manage.py makemigrations
python manage.py migrate
```

### 5. Frontend Configuration

Open a new terminal window, navigate to the frontend directory, and install the Node modules.

```bash
cd frontend
npm install
```

## ⚡ Running the Application

You must run both development servers simultaneously.

**Terminal 1 (Backend):**

```bash
# Ensure your virtual environment is active
python manage.py runserver
```

**Terminal 2 (Frontend):**

```bash
cd frontend
npm run dev
```

The application will be accessible at `http://localhost:5173`.

## 📁 Project Structure

```text
CoLab_Studio/
├── core/                       # Django project configuration
│   ├── asgi.py
│   ├── jwt_middleware.py
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
│
├── frontend/                   # React + Vite frontend
│   ├── public/                 # Public assets
│   └── src/
│       ├── assets/             # Images and visual assets
│       ├── components/         # Reusable UI components
│       ├── hooks/              # Custom React hooks
│       ├── pages/              # Application pages
│       ├── routes/             # Route protection
│       ├── services/           # API services
│       ├── store/              # Zustand state management
│       ├── utils/              # Utility functions
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
│
├── users/                      # Authentication & user management
│   ├── migrations/
│   ├── models.py
│   ├── serializers.py
│   └── views.py
│
├── workspaces/                 # Workspace & collaboration engine
│   ├── migrations/
│   ├── consumers.py            # WebSocket consumers
│   ├── middleware.py
│   ├── models.py
│   ├── permissions.py          # RBAC
│   ├── routing.py              # WebSocket routing
│   ├── serializers.py
│   └── views.py
│
├── manage.py                   # Django management utility
├── requirements.txt            # Backend dependencies
├── package.json
└── README.md                   # Project documentation
```

## 📄 License

*Developed for research and academic evaluation at Northern University Bangladesh.*

Copyright © 2026. All rights reserved.
