# Multi-Tenant Task Management System

A Node.js + TypeScript backend implementing multi-tenant task management with tenant-level data isolation and RBAC.

## Features
- Tenant isolation via `tenantId` on every data operation
- Role-based access control: `owner`, `admin`, `member`
- Authentication with JWT
- Task, project, user, and tenant management endpoints
- Prisma ORM + SQLite for easy local setup

## Setup
1. `npm install`
2. `npx prisma generate`
3. `npx prisma migrate dev --name init`
4. `npm run seed`
5. `npm run dev`

## Tenant access
- Each request must include `x-tenant-id`
- Authenticated user is validated against the same tenant

## Notes
- Use `POST /auth/login` to authenticate and get a token
- Use the token in `Authorization: Bearer <token>` header
