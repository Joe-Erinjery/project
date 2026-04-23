# Multi-Tenant Task Management System - Architecture & Design Guide

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        API Layer                                 │
│  ┌──────────────┬──────────────┬──────────────┬──────────────┐  │
│  │   /auth      │   /users     │   /tasks     │  /tenants    │  │
│  └──────────────┴──────────────┴──────────────┴──────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│                    Express Middleware                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Tenant Middleware (Extract & Validate x-tenant-id)     │  │
│  │  Auth Middleware (Verify JWT token)                     │  │
│  │  RBAC Middleware (Role-based access enforcement)        │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│               Business Logic & Database Access                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Prisma ORM + Data Isolation Layer                       │  │
│  │  - Query filters by tenantId on every operation          │  │
│  │  - Tenant-scoped user authentication                     │  │
│  │  - Tenant-specific project & task management             │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│                      SQLite Database                             │
│  ┌──────────────┬──────────────┬──────────────┬──────────────┐  │
│  │   Tenants    │    Users     │   Projects   │    Tasks     │  │
│  └──────────────┴──────────────┴──────────────┴──────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Model

### Tenant Entity
Represents an isolated organization/workspace.

```typescript
Tenant {
  id: String (unique)
  name: String
  createdAt: DateTime
  users: User[] (relation)
  projects: Project[] (relation)
  tasks: Task[] (implicit via projects)
}
```

**Isolation Properties:**
- Owns all users, projects, and tasks
- Only users in the same tenant can access tenant data
- No shared data between tenants

### User Entity
Represents a person in a tenant with RBAC role.

```typescript
User {
  id: String (unique)
  email: String (unique across all tenants)
  name: String
  passwordHash: String (bcrypt hashed)
  role: Role (owner | admin | member)
  tenantId: String (foreign key to Tenant)
  assignedTasks: Task[] (inverse relation)
}
```

**Isolation Properties:**
- Must belong to exactly one tenant
- Email is globally unique (no user can have same email in different tenants)
- User role defines permissions within their tenant only

### Project Entity
Represents a project/workspace within a tenant.

```typescript
Project {
  id: String (unique)
  name: String
  description: String (nullable)
  tenantId: String (foreign key to Tenant)
  tasks: Task[] (relation)
}
```

**Isolation Properties:**
- Scoped to a single tenant via tenantId
- Only users in the same tenant can access

### Task Entity
Represents a work item with status and assignment.

```typescript
Task {
  id: String (unique)
  title: String
  description: String (nullable)
  status: TaskStatus (todo | in_progress | done)
  tenantId: String (foreign key to Tenant)
  projectId: String (foreign key to Project)
  assigneeId: String (nullable, foreign key to User)
  dueDate: DateTime (nullable)
}
```

**Isolation Properties:**
- Scoped to a single tenant via tenantId
- Project must belong to same tenant
- Assignee must belong to same tenant (validated on create/update)

---

## Data Isolation Strategy

### Query-Level Isolation

Every database query includes a `tenantId` filter:

```typescript
// ✅ CORRECT - Always filtered by tenantId
const tasks = await prisma.task.findMany({
  where: { 
    tenantId: req.tenantId,    // Tenant isolation
    projectId: projectId
  }
});

// ❌ WRONG - Would expose other tenants' data
const tasks = await prisma.task.findMany({
  where: { projectId: projectId }
});
```

### Request-Level Isolation

Each request must include tenant context:

1. **Header validation**: `x-tenant-id` header required
2. **Token validation**: JWT tenantId must match header tenantId
3. **Record validation**: Returned records belong to requesting tenant

```typescript
// Request flow:
// 1. Extract tenant from header
const tenantId = req.header('x-tenant-id');

// 2. Extract tenant from token
const tokenTenantId = req.user.tenantId;

// 3. Verify match (in auth middleware)
if (tokenTenantId !== tenantId) {
  return res.status(401).json({ error: 'Tenant mismatch' });
}

// 4. Use tenantId in queries
const record = await db.find({ tenantId, id });
```

---

## Role-Based Access Control (RBAC)

### Role Hierarchy

```
Owner (super-user in tenant)
├── All user management (create/edit/delete)
├── All project management
└── Full task management

Admin (elevated permissions)
├── User management (create/edit, cannot delete users)
├── Project management (create/edit)
└── Task management (all)

Member (standard user)
├── View own profile
├── View projects in tenant
├── Create and edit own tasks
└── View all tenant tasks
```

### RBAC Middleware

```typescript
export const requireRole = (allowed: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role;
    if (!role || !allowed.includes(role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};

// Usage:
router.delete('/:id', requireRole(['owner']), (req, res) => {
  // Only owner can delete
});
```

---

## Authentication Flow

### Registration (Create Tenant)

```
1. POST /auth/register
   └─ Create Tenant
   └─ Create User (role: owner)
   └─ Generate JWT token
   └─ Return token + tenantId

2. Client stores:
   - tenantId
   - token
   - email
```

### Login

```
1. POST /auth/login
   └─ Verify email exists in requested tenant
   └─ Verify password hash matches
   └─ Generate new JWT token
   └─ Return token

2. Client updates token
```

### Protected Request

```
1. Include headers:
   - x-tenant-id: <tenantId>
   - Authorization: Bearer <token>

2. Middleware validation:
   └─ Extract tenantId from header
   └─ Extract token from Authorization header
   └─ Verify token (signature, expiration)
   └─ Verify token.tenantId === header.tenantId
   └─ Attach user context to request

3. Route handler:
   └─ User context available as req.user
   └─ Tenant context available as req.tenantId
```

---

## Security Best Practices Implemented

### 1. Password Security
- ✅ Bcrypt hashing with 10 salt rounds
- ✅ Passwords never stored in plain text
- ✅ Passwords never logged or exposed

### 2. Token Security
- ✅ JWT tokens with 8-hour expiration
- ✅ Token contains tenantId to prevent cross-tenant token usage
- ✅ Secret key configurable via environment

### 3. Data Isolation
- ✅ Every query filtered by tenantId
- ✅ Cross-reference validation (assignee in same tenant)
- ✅ No way to query or access another tenant's data

### 4. HTTP Security
- ✅ Helmet.js for security headers
- ✅ CORS can be configured
- ✅ Input validation on all endpoints

### 5. Access Control
- ✅ Role-based permissions enforced
- ✅ Owner/admin required for destructive operations
- ✅ Users can only act within their tenant

---

## Multi-Tenancy Patterns

### Database Pattern: Single Database, Shared Schema
- Single SQLite database
- All tenants stored in same tables
- Isolation via Row-Level Filters (tenantId column)
- Cost-effective for small-medium scale
- Simple to developer and debug

### Alternative Patterns (Future Scaling)

**Database-per-Tenant:**
- Each tenant gets separate database
- Maximum isolation, maximum cost
- Used when large enterprises 

**Schema-per-Tenant:**
- One database per tenant
- Medium isolation, balanced cost
- Used when tens of tenants

---

## File Structure

```
multi-tenant-task-management-sys/
├── src/
│   ├── index.ts                 # Entry point
│   ├── app.ts                   # Express app setup
│   ├── lib/
│   │   ├── prisma.ts            # Prisma client singleton
│   │   └── security.ts          # JWT & password utilities
│   ├── middleware/
│   │   ├── tenant.ts            # Tenant extraction
│   │   ├── auth.ts              # JWT verification
│   │   └── rbac.ts              # Role-based access
│   ├── routes/
│   │   ├── auth.ts              # Register, login
│   │   ├── users.ts             # User CRUD
│   │   ├── tasks.ts             # Task CRUD
│   │   └── tenants.ts           # Tenant & project management
│   └── types/
│       └── express.d.ts         # TypeScript augmentation
├── prisma/
│   ├── schema.prisma            # Data model
│   └── seed.ts                  # Initial data
├── package.json
├── tsconfig.json
├── .env.example
├── README.md
├── API.md                       # API documentation
└── ARCHITECTURE.md              # This file
```

---

## Development & Deployment

### Local Development
```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

### Production Deployment
```bash
# Build
npm run build

# Setup database
DATABASE_URL="postgresql://..." npx prisma migrate deploy
npx prisma db seed

# Start
NODE_ENV=production npm start
```

### Environment Variables
```
PORT=4000                           # API port
JWT_SECRET=<strong-random-key>      # For signing tokens
DATABASE_URL="file:./prisma/dev.db" # SQLite for dev, PostgreSQL for prod
```

---

## Scaling Considerations

### Current Limitations
- SQLite: Good for development, single-file database
- No built-in horizontal scaling
- Single API instance

### For Production Scale
1. **Database**: Migrate to PostgreSQL or MySQL
2. **Caching**: Add Redis for token validation, task queries
3. **API**: Horizontal scaling with load balancer
4. **Queue**: Background job processing for bulk operations
5. **Monitoring**: Logging, metrics, error tracking

### Data Growth Strategy
- Current: Single database, row-level filtering
- 10k+ users: Monitor query performance, consider schema-per-tenant
- 100k+ users: Database-per-tenant with routing layer

---

## Testing Checklist

- [ ] Tenant isolation: Can't access other tenant's data
- [ ] RBAC enforcement: Non-owners can't delete users
- [ ] Data consistency: Task's assignee must be in same tenant
- [ ] Token validation: Expired/invalid tokens rejected
- [ ] Cross-tenant tokens: Token from tenant A fails on tenant B header
- [ ] Soft errors: 404 on cross-tenant access, not 403
