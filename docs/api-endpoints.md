# Memoire Project — REST API Endpoints Design

API specification for the **Memoire Project** (Freelance Marketplace Platform connecting **students**, **companies**, and **administrators**).

- **Base URL:** `http://localhost:5000/api`
- **Authentication:** JWT Bearer Token (`Authorization: Bearer <accessToken>`)
- **Roles:** `student`, `company`, `admin`
- **Postman Collection:** [postman_collection.json](./postman_collection.json)

---

## 1. Unified Response & Error Contract

Every endpoint returns JSON using the unified structure:

### Success Response
```json
{
  "success": true,
  "data": {},
  "message": "Human-readable status message"
}
```

### Error Response
```json
{
  "success": false,
  "data": null,
  "message": "Human-readable error description"
}
```

### Validation Error (`400 Bad Request`)
```json
{
  "success": false,
  "data": {
    "errors": [
      {
        "field": "body.email",
        "message": "Invalid email address"
      }
    ]
  },
  "message": "Validation failed"
}
```

---

## 2. Core Middlewares

| Middleware | Signature | Purpose |
| --- | --- | --- |
| `authenticate` | `authenticate(req, res, next)` | Verifies the `Authorization: Bearer <token>` JWT access token and attaches `req.user` (`{ id, email, role }`). Returns `401` if missing, malformed, or expired. |
| `authorize` | `authorize(...roles)` | Verifies `req.user.role` is included in `roles` (e.g. `authorize('admin')` or `authorize('student', 'company')`). Returns `403` if unauthorized. |
| `validate` | `validate(schema)` | Validates `{ body, query, params }` against a Zod schema, attaches parsed values to `req.validated`, updates `req.body`, and forwards `ZodError` (`400`) on failure. |
| `notFoundHandler` | `notFoundHandler(req, res, next)` | Forwards unmatched routes as a `404` `AppError`. |
| `errorHandler` | `errorHandler(err, req, res, next)` | Normalizes `AppError`, `ZodError`, JWT errors, and unexpected exceptions into `{ success: false, data, message }`. |

---

## 3. Endpoints Catalog

### 3.1 System & Health

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | — | Returns server status, uptime, timestamp, environment, and API version | Implemented |

---

### 3.2 Authentication (`/api/auth`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `validate(registerSchema)` | Register a new `student` or `company` account | Planned |
| `POST` | `/api/auth/login` | Public | `validate(loginSchema)` | Authenticate with email/password and issue access + refresh tokens | Planned |
| `POST` | `/api/auth/refresh` | Public | `validate(refreshSchema)` | Exchange a valid refresh token for a new access token | Planned |
| `POST` | `/api/auth/logout` | Authenticated | `authenticate` | Revoke the active refresh token/session | Planned |
| `GET` | `/api/auth/me` | Authenticated | `authenticate` | Retrieve the authenticated user's profile | Planned |
| `PATCH` | `/api/auth/change-password` | Authenticated | `authenticate`, `validate(changePasswordSchema)` | Update the current user's password | Planned |

---

### 3.3 Users & Profiles (`/api/users`, `/api/students`, `/api/companies`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/users/:id` | Authenticated | `authenticate`, `validate(idParamSchema)` | Get public account summary for a user | Planned |
| `PATCH` | `/api/users/me` | Authenticated | `authenticate`, `validate(updateUserSchema)` | Update shared user fields (name, phone, avatar, bio) | Planned |
| `GET` | `/api/students` | Public | `validate(listStudentsQuerySchema)` | Search and filter student freelancers by skills, university, or availability | Planned |
| `GET` | `/api/students/:id` | Public | `validate(idParamSchema)` | View a student's public profile and portfolio | Planned |
| `PUT` | `/api/students/me/profile` | `student` | `authenticate`, `authorize('student')`, `validate(studentProfileSchema)` | Update student skills, university, major, portfolio URLs, and rate | Planned |
| `GET` | `/api/companies/:id` | Public | `validate(idParamSchema)` | View a company's public profile | Planned |
| `PUT` | `/api/companies/me/profile` | `company` | `authenticate`, `authorize('company')`, `validate(companyProfileSchema)` | Update company name, industry, website, and verification metadata | Planned |

---

### 3.4 Projects / Missions (`/api/projects`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/projects` | Public | `validate(listProjectsQuerySchema)` | List/search freelance missions with pagination, category, budget, and skill filters | Planned |
| `GET` | `/api/projects/:id` | Public | `validate(idParamSchema)` | Get full details of a freelance project | Planned |
| `POST` | `/api/projects` | `company` | `authenticate`, `authorize('company')`, `validate(createProjectSchema)` | Publish a new freelance project | Planned |
| `PATCH` | `/api/projects/:id` | `company` | `authenticate`, `authorize('company')`, `validate(updateProjectSchema)` | Edit a project owned by the authenticated company | Planned |
| `PATCH` | `/api/projects/:id/status` | `company`, `admin` | `authenticate`, `authorize('company', 'admin')`, `validate(updateProjectStatusSchema)` | Transition project status (`open`, `in_progress`, `completed`, `cancelled`) | Planned |
| `DELETE` | `/api/projects/:id` | `company`, `admin` | `authenticate`, `authorize('company', 'admin')`, `validate(idParamSchema)` | Delete or archive a project | Planned |

---

### 3.5 Proposals / Applications (`/api/proposals`, `/api/projects/:projectId/proposals`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/projects/:projectId/proposals` | `student` | `authenticate`, `authorize('student')`, `validate(createProposalSchema)` | Submit a proposal (cover letter, bid amount, timeline) for an open project | Planned |
| `GET` | `/api/projects/:projectId/proposals` | `company`, `admin` | `authenticate`, `authorize('company', 'admin')`, `validate(projectProposalsParamsSchema)` | List all proposals submitted to a project | Planned |
| `GET` | `/api/proposals/me` | `student` | `authenticate`, `authorize('student')`, `validate(paginationQuerySchema)` | List proposals submitted by the authenticated student | Planned |
| `PATCH` | `/api/proposals/:id` | `student` | `authenticate`, `authorize('student')`, `validate(updateProposalSchema)` | Edit a pending proposal before company review | Planned |
| `PATCH` | `/api/proposals/:id/status` | `company` | `authenticate`, `authorize('company')`, `validate(updateProposalStatusSchema)` | Accept or reject a student proposal (creates contract on acceptance) | Planned |
| `DELETE` | `/api/proposals/:id` | `student` | `authenticate`, `authorize('student')`, `validate(idParamSchema)` | Withdraw a pending proposal | Planned |

---

### 3.6 Contracts & Milestones (`/api/contracts`, `/api/milestones`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/contracts` | Authenticated | `authenticate`, `validate(listContractsQuerySchema)` | List contracts for the current user (or all for `admin`) | Planned |
| `GET` | `/api/contracts/:id` | Authenticated | `authenticate`, `validate(idParamSchema)` | Get contract details and associated milestones | Planned |
| `POST` | `/api/contracts/:id/milestones` | `company` | `authenticate`, `authorize('company')`, `validate(createMilestoneSchema)` | Add a deliverable milestone to an active contract | Planned |
| `PATCH` | `/api/milestones/:id/status` | `student`, `company` | `authenticate`, `authorize('student', 'company')`, `validate(updateMilestoneStatusSchema)` | Update milestone state (`in_progress`, `submitted`, `approved`, `revision_requested`) | Planned |
| `PATCH` | `/api/contracts/:id/complete` | `company`, `admin` | `authenticate`, `authorize('company', 'admin')`, `validate(idParamSchema)` | Mark a contract as completed | Planned |

---

### 3.7 Messaging (`/api/conversations`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/conversations` | Authenticated | `authenticate` | List conversations for the authenticated user | Planned |
| `POST` | `/api/conversations` | Authenticated | `authenticate`, `validate(createConversationSchema)` | Start or fetch a conversation with another participant | Planned |
| `GET` | `/api/conversations/:id/messages` | Authenticated | `authenticate`, `validate(listMessagesSchema)` | Retrieve paginated messages for a conversation | Planned |
| `POST` | `/api/conversations/:id/messages` | Authenticated | `authenticate`, `validate(sendMessageSchema)` | Send a message inside a conversation | Planned |

---

### 3.8 Reviews & Ratings (`/api/reviews`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/reviews` | `student`, `company` | `authenticate`, `authorize('student', 'company')`, `validate(createReviewSchema)` | Leave a 1–5 rating and review after contract completion | Planned |
| `GET` | `/api/users/:id/reviews` | Public | `validate(listReviewsSchema)` | List reviews received by a user | Planned |

---

### 3.9 Notifications (`/api/notifications`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/notifications` | Authenticated | `authenticate`, `validate(paginationQuerySchema)` | List notifications for the authenticated user | Planned |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | `authenticate`, `validate(idParamSchema)` | Mark a single notification as read | Planned |
| `PATCH` | `/api/notifications/read-all` | Authenticated | `authenticate` | Mark all unread notifications as read | Planned |

---

### 3.10 Administration (`/api/admin`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/admin/stats` | `admin` | `authenticate`, `authorize('admin')` | Get platform-wide statistics (users, projects, contracts, verifications) | Planned |
| `GET` | `/api/admin/users` | `admin` | `authenticate`, `authorize('admin')`, `validate(adminListUsersSchema)` | List and filter all platform users | Planned |
| `PATCH` | `/api/admin/users/:id/verify` | `admin` | `authenticate`, `authorize('admin')`, `validate(verifyUserSchema)` | Approve or reject student/company identity verification | Planned |
| `PATCH` | `/api/admin/users/:id/status` | `admin` | `authenticate`, `authorize('admin')`, `validate(updateUserStatusSchema)` | Activate or suspend a user account | Planned |
| `GET` | `/api/admin/reports` | `admin` | `authenticate`, `authorize('admin')`, `validate(paginationQuerySchema)` | View submitted abuse/dispute reports | Planned |
| `PATCH` | `/api/admin/reports/:id` | `admin` | `authenticate`, `authorize('admin')`, `validate(resolveReportSchema)` | Resolve or dismiss a moderation report | Planned |

---

## 4. Standard HTTP Status Codes

| Code | Meaning | Typical Cause |
| --- | --- | --- |
| `200` | OK | Successful `GET`, `PATCH`, `PUT`, or `DELETE` |
| `201` | Created | Resource successfully created via `POST` |
| `400` | Bad Request | Zod validation failure or malformed JSON payload |
| `401` | Unauthorized | Missing, invalid, or expired JWT token / invalid credentials |
| `403` | Forbidden | Authenticated user lacks required role (`authorize(role)`) or ownership |
| `404` | Not Found | Unknown route or non-existent resource |
| `409` | Conflict | Duplicate email or invalid state transition |
| `500` | Internal Server Error | Unhandled server exception |
