# Smart Task Management System

A full-stack MERN-based task management application with JWT authentication and an AI-powered task assistant. The application allows users to securely manage tasks, track their progress, and interact with an AI assistant for task-related actions and daily summaries.
#video link- https://drive.google.com/file/d/1y_lCvsGyROFbtw5GZPkuhYMX2-BoCqdh/view?usp=sharing

## Features

* User registration and login
* JWT-based authentication
* Protected API routes
* Create, read, update, and delete tasks
* Task status management
* Task priority management
* Due-date management
* User-specific task data
* AI-powered task assistant
* AI-assisted task creation
* Task status and priority queries
* Today's task listing
* Overdue task listing
* Daily task summary
* Gemini API integration
* Responsive React interface

## Tech Stack

### Frontend

* React
* TypeScript
* Vite
* CSS

### Backend

* Node.js
* Express.js
* TypeScript
* REST API

### Database

* MongoDB
* Mongoose

### Authentication

* JSON Web Token (JWT)
* bcryptjs for password hashing

### AI

* Google Gemini API

## System Architecture

```text
                    SMART TASK MANAGEMENT SYSTEM
                              │
                              ▼
                     ┌─────────────────┐
                     │ React Frontend  │
                     │                 │
                     │ Dashboard       │
                     │ Authentication  │
                     │ Task Management │
                     │ AI Assistant    │
                     └────────┬────────┘
                              │
                         REST API / HTTP
                              │
                              ▼
                     ┌─────────────────┐
                     │ Express Backend │
                     │                 │
                     │ Routes          │
                     │ Middleware      │
                     │ Controllers     │
                     │ Services        │
                     └───────┬───┬─────┘
                             │   │
                 ┌───────────┘   └────────────┐
                 ▼                            ▼
          ┌─────────────┐              ┌─────────────┐
          │   MongoDB   │              │ Gemini API  │
          │             │              │             │
          │ Users       │              │ AI Assistant│
          │ Tasks       │              │ Responses   │
          └─────────────┘              └─────────────┘
```

## Application Flow

### Authentication Flow

```text
User
  │
  ▼
React Login/Register
  │
  ▼
Express Authentication API
  │
  ▼
User Validation
  │
  ▼
Password Verification / Hashing
  │
  ▼
JWT Token
  │
  ▼
Authenticated Requests
```

### Task Management Flow

```text
User
  │
  ▼
React Task Dashboard
  │
  ▼
Task REST API
  │
  ▼
Authentication Middleware
  │
  ▼
Task Controller
  │
  ▼
MongoDB
  │
  ▼
Task Response
  │
  ▼
React Dashboard
```

### AI Assistant Flow

```text
User
  │
  │ "Summarise my day"
  ▼
React AI Assistant
  │
  ▼
Assistant API
  │
  ▼
Authentication Middleware
  │
  ▼
Assistant Controller
  │
  ├──────────────► MongoDB
  │                 │
  │                 └── User's Tasks
  │
  ▼
AI Service
  │
  ▼
Gemini API
  │
  ▼
Generated Summary
  │
  ▼
React AI Assistant
```

## Project Structure

```text
smart-task-management/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.*
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.ts
│   ├── package.json
│   └── tsconfig.json
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Environment Variables

Create a `.env` file in the backend according to the project's configuration.

Example:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Do not commit real credentials or API keys to GitHub.

## Installation

Clone the repository and install the project dependencies.

```bash
git clone <repository-url>
cd smart-task-management
npm install
```

Install frontend and backend dependencies if required:

```bash
npm run install-all
```

## Running the Application

### Development

The root project provides a development command for running the application.

```bash
npm run dev
```

Alternatively, frontend and backend can be run separately from their respective directories.

### Frontend

```bash
cd client
npm install
npm run dev
```

### Backend

```bash
cd server
npm install
npm run dev
```

## Build

Before deployment, verify that the application builds successfully:

```bash
npm run build
```

The build process verifies the frontend and backend production builds.

## AI Assistant

The AI Assistant is integrated into the task management system to provide task-focused assistance.

Supported interactions include:

* Creating tasks using natural language
* Updating task status
* Deleting tasks
* Viewing pending tasks
* Viewing completed tasks
* Viewing today's tasks
* Viewing overdue tasks
* Prioritizing tasks
* Generating a daily task summary
* General task-related AI responses

Example:

```text
Summarise my day
```

The assistant retrieves the authenticated user's relevant tasks and generates a concise summary using the configured Gemini model.

## API Overview

### Authentication

```text
POST /api/auth/register
POST /api/auth/login
```

### Tasks

The task API provides endpoints for managing authenticated user's tasks.

```text
GET    /api/tasks
POST   /api/tasks
PUT    /api/tasks/:id
DELETE /api/tasks/:id
```

### AI Assistant

```text
POST /api/assistant
```

The assistant endpoint accepts a natural-language task request from an authenticated user.

## Security

* Passwords are hashed before storage.
* JWT authentication protects authenticated resources.
* User-specific task access is enforced on the backend.
* API keys are stored using environment variables.
* Sensitive `.env` files are excluded from version control.
* Internal database IDs are not exposed unnecessarily in assistant responses.

## Git Workflow

The project follows a feature-based Git workflow:

```text
feature/*
    │
    ▼
develop
    │
    ▼
Pull Request
    │
    ▼
main
```

### Branches

* `main` — stable/production branch
* `develop` — integration and testing branch
* `feature/*` — individual feature development branches

### Development Process

1. Create a feature branch.
2. Implement the feature.
3. Test the changes locally.
4. Commit the changes with a meaningful commit message.
5. Push the feature branch to GitHub.
6. Create a Pull Request into `develop`.
7. Review and merge the Pull Request.
8. Test the integrated changes on `develop`.
9. Create a Pull Request from `develop` to `main`.
10. Merge the Pull Request into `main`.

Example:

```text
feature/ai-assistant
        │
        ▼
     develop
        │
        ▼
   Pull Request
        │
        ▼
      main
```

## Deployment Architecture

For production deployment, the application can be deployed as separate frontend and backend services.

```text
                 Production User
                       │
                       ▼
                React Frontend
                       │
                       │ HTTPS API Requests
                       ▼
                Express Backend
                  /          \
                 /            \
                ▼              ▼
           MongoDB Atlas    Gemini API
```

Production environment variables must be configured on the respective hosting platforms.

## Future Enhancements

Possible future improvements include:

* Task reminders and notifications
* Calendar integration
* Advanced task search and filtering
* Task analytics
* AI-based task planning
* Recurring tasks
* Improved mobile experience
* Role-based access control

## Screenshots

![Login](screenshots/login.png)
![Task Dashboard](screenshots/dashboard.png)
![Task Management](screenshots/task.png)
![AI Assistant](screenshots/aiassistant.png)

## License

This project is developed for educational and project purposes.
