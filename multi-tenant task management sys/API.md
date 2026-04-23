# Multi-Tenant Task Management System - API Documentation

## Overview
Multi-tenant REST API with tenant-level data isolation and Role-Based Access Control (RBAC).

### Authentication Flow
1. **Register**: Create a new tenant and user account → Receive JWT token
2. **Login**: Authenticate with credentials → Receive JWT token
3. **Include token**: Use `Authorization: Bearer <token>` on all protected routes
4. **Include tenant**: Use `x-tenant-id: <tenantId>` header on all requests

---

## Authentication Endpoints

### POST /auth/register
Register a new tenant with an owner account.

**Headers:**
```
x-tenant-id: (any temporary value - not validated on registration)
```

**Body:**
```json
{
  "tenantName": "Acme Corp",
  "email": "owner@acme.local",
  "name": "John Doe",
  "password": "SecurePassword123!"
}
```

**Response (201):**
```json
{
  "tenantId": "cm123abc",
  "user": {
    "id": "user123",
    "email": "owner@acme.local",
    "name": "John Doe",
    "role": "owner"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST /auth/login
Login with email and password.

**Headers:**
```
x-tenant-id: cm123abc
```

**Body:**
```json
{
  "email": "owner@acme.local",
  "password": "SecurePassword123!"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## User Management Endpoints

### GET /users
Retrieve all users in the tenant. **Requires: owner or admin role**

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": "user123",
    "email": "owner@acme.local",
    "name": "John Doe",
    "role": "owner"
  },
  {
    "id": "user456",
    "email": "member@acme.local",
    "name": "Jane Smith",
    "role": "member"
  }
]
```

### POST /users
Add a new user to the tenant. **Requires: owner or admin role**

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Body:**
```json
{
  "email": "newuser@acme.local",
  "name": "New User",
  "password": "NewPassword123!",
  "role": "member"
}
```

**Response (201):**
```json
{
  "id": "user789",
  "email": "newuser@acme.local",
  "name": "New User",
  "role": "member"
}
```

### GET /users/me
Retrieve currently authenticated user.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": "user123",
  "email": "owner@acme.local",
  "tenantId": "cm123abc",
  "role": "owner"
}
```

### PATCH /users/:id
Update user details. **Requires: owner or admin role**

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Updated Name",
  "role": "admin"
}
```

**Response (200):**
```json
{
  "message": "User updated"
}
```

### DELETE /users/:id
Remove user from tenant. **Requires: owner role**

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "User removed"
}
```

---

## Task Management Endpoints

### GET /tasks
Retrieve all tasks in the tenant.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": "task123",
    "title": "Design task board",
    "description": "Create a working task board",
    "status": "todo",
    "projectId": "proj456",
    "assigneeId": "user456",
    "dueDate": "2026-05-23T00:00:00Z",
    "assignee": {
      "id": "user456",
      "email": "member@acme.local",
      "name": "Jane Smith"
    },
    "project": {
      "id": "proj456",
      "name": "Platform Launch"
    }
  }
]
```

### POST /tasks
Create a new task.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Body:**
```json
{
  "title": "Implement task creation",
  "description": "Build API endpoint for task creation",
  "projectId": "proj456",
  "assigneeId": "user456",
  "dueDate": "2026-06-01T00:00:00Z"
}
```

**Response (201):**
```json
{
  "id": "task789",
  "title": "Implement task creation",
  "description": "Build API endpoint for task creation",
  "status": "todo",
  "tenantId": "cm123abc",
  "projectId": "proj456",
  "assigneeId": "user456",
  "dueDate": "2026-06-01T00:00:00Z"
}
```

### GET /tasks/:id
Retrieve a specific task.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": "task123",
  "title": "Design task board",
  "description": "Create a working task board",
  "status": "todo",
  "projectId": "proj456",
  "assigneeId": "user456",
  "dueDate": "2026-05-23T00:00:00Z",
  "assignee": {
    "id": "user456",
    "email": "member@acme.local",
    "name": "Jane Smith"
  },
  "project": {
    "id": "proj456",
    "name": "Platform Launch"
  }
}
```

### PATCH /tasks/:id
Update task details.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Body:**
```json
{
  "title": "Updated Title",
  "status": "in_progress",
  "assigneeId": "user123"
}
```

**Response (200):**
```json
{
  "message": "Task updated"
}
```

### DELETE /tasks/:id
Delete a task. **Requires: owner or admin role**

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Task deleted"
}
```

---

## Tenant Management Endpoints

### GET /tenants/me
Retrieve current tenant information.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": "cm123abc",
  "name": "Acme Corp",
  "createdAt": "2026-04-20T10:30:00Z"
}
```

### GET /tenants/projects
List all projects in the tenant.

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": "proj456",
    "name": "Platform Launch",
    "description": "Tasks for the launch sprint",
    "tenantId": "cm123abc"
  }
]
```

### POST /tenants/projects
Create a new project. **Requires: owner or admin role**

**Headers:**
```
x-tenant-id: cm123abc
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Q2 Development",
  "description": "Development tasks for Q2"
}
```

**Response (201):**
```json
{
  "id": "proj789",
  "name": "Q2 Development",
  "description": "Development tasks for Q2",
  "tenantId": "cm123abc"
}
```

---

## Role-Based Access Control

### Role Definitions

| Role    | Permissions |
|---------|----------|
| **owner** | Full access: create/edit/delete users, projects, tasks |
| **admin** | Create/edit users and projects; create/edit tasks |
| **member** | View projects/tasks; create/edit own assigned tasks |

### Role-Protected Endpoints

| Endpoint | Required Role |
|----------|-------|
| `GET /users` | owner, admin |
| `POST /users` | owner, admin |
| `PATCH /users/:id` | owner, admin |
| `DELETE /users/:id` | owner |
| `POST /tenants/projects` | owner, admin |
| `PATCH /tasks/:id` | member (owner/admin can always edit) |
| `DELETE /tasks/:id` | owner, admin |

---

## Data Isolation & Security

### Tenant Isolation
- Every request includes `x-tenant-id` header
- All data queries filtered by `tenantId`
- Cross-tenant access is **impossible** via query filters
- User can only belong to one tenant

### JWT Token Structure
```json
{
  "id": "user123",
  "email": "owner@acme.local",
  "tenantId": "cm123abc",
  "role": "owner",
  "iat": 1234567890,
  "exp": 1234604690
}
```

### Authentication Flow
1. Token must be valid (signature, expiration)
2. Token's `tenantId` must match request's `x-tenant-id` header
3. Missing/invalid tokens return 401 Unauthorized

---

## Error Responses

### 400 Bad Request
Missing or invalid required fields.
```json
{
  "error": "title and projectId are required"
}
```

### 401 Unauthorized
Missing/invalid token or tenant mismatch.
```json
{
  "error": "Invalid token"
}
```

### 403 Forbidden
Insufficient permissions for the requested operation.
```json
{
  "error": "Forbidden: insufficient permissions"
}
```

### 404 Not Found
Resource not found or belongs to different tenant.
```json
{
  "error": "Task not found"
}
```

### 409 Conflict
Resource already exists.
```json
{
  "error": "User already exists"
}
```

---

## Quick Start Example

```bash
# 1. Register a new tenant and get token
curl -X POST http://localhost:4000/auth/register \
  -H "x-tenant-id: temp" \
  -H "Content-Type: application/json" \
  -d '{
    "tenantName": "My Org",
    "email": "owner@myorg.local",
    "name": "Owner Name",
    "password": "Pass123!"
  }'

# Save tenantId and token from response

# 2. Login to get a new token
curl -X POST http://localhost:4000/auth/login \
  -H "x-tenant-id: <tenantId>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "owner@myorg.local",
    "password": "Pass123!"
  }'

# 3. Create a project
curl -X POST http://localhost:4000/tenants/projects \
  -H "x-tenant-id: <tenantId>" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "My Project", "description": "Project description"}'

# 4. Create a task
curl -X POST http://localhost:4000/tasks \
  -H "x-tenant-id: <tenantId>" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "First Task",
    "projectId": "<projectId>"
  }'

# 5. Get all tasks
curl -X GET http://localhost:4000/tasks \
  -H "x-tenant-id: <tenantId>" \
  -H "Authorization: Bearer <token>"
```
