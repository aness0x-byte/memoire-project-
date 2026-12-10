# Memoire Project (StudentHub) — REST API Endpoints Design

API specification for the **Student Micro-Tasking Hub** — an **Admin-Mediated Concierge Brokerage Marketplace** connecting **University Students**, **Companies / Startups**, and a **Super-Admin Broker**.

- **Base URL:** `http://localhost:5000/api`
- **Authentication:** JWT Bearer Token (`Authorization: Bearer <accessToken>`)
- **Roles:** `STUDENT`, `COMPANY`, `SUPER_ADMIN`
- **Postman Collection:** [postman_collection.json](./postman_collection.json)

---

## 1. Core Architectural Rules (From Prototype & PRD)

1. **Privacy Shield & Anti-Circumvention:**
   - Public and unmatched catalog endpoints (`/api/catalog/talent`, `/api/catalog/tasks`, `/api/catalog/proposals`) strictly project anonymized DTOs (`anonymousCode` such as `STU-9402`, `CMP-1284`, `referenceCode` such as `TSK-7840`).
   - PII (`fullName`, `phone`, `universityEmail`, `studentIdDocUrl`, `companyName`, `contactPersonName`, `contactPhone`, `corporateWebsite`) is **never** returned in public/unmatched responses.
   - Contact details are facilitated only inside an Admin-brokered **Deal Room** once a `MatchmakingDeal` reaches `MATCHED_CONNECTED`.
2. **Admin-Mediated Brokerage (Zero Unmediated Messaging):**
   - Students and Companies do not message each other directly; communication flows through `DealFacilitationLog` entries mediated by `SUPER_ADMIN`. Internal admin notes (`isInternalNote: true`) are strictly filtered out for `STUDENT` and `COMPANY` callers.
3. **Off-Platform Settlement Ledger (Zero Payment Gateways):**
   - No Stripe/PayPal/card gateway integration. Financial settlement is tracked manually via `CommissionLedgerEntry` (`PENDING_INVOICE` → `INVOICED` → `CLIENT_PAID` → `STUDENT_DISBURSED` → `FULLY_SETTLED`).

---

## 2. Unified Response & Error Contract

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

## 3. Core Middlewares

| Middleware | Signature | Purpose |
| --- | --- | --- |
| `authenticate` | `authenticate(req, res, next)` | Verifies `Authorization: Bearer <token>` and attaches `req.user` (`{ id, email, role }`). Returns `401` if missing, invalid, or expired. |
| `authorize` | `authorize(...roles)` | Restricts route access to specified `UserRole` values (e.g. `authorize('SUPER_ADMIN')` or `authorize('STUDENT', 'COMPANY')`). Returns `403` if unauthorized. |
| `validate` | `validate(schema)` | Validates `{ body, query, params }` against a Zod schema, attaches parsed values to `req.validated`, updates `req.body`, and forwards `ZodError` (`400`) on failure. |
| `notFoundHandler` | `notFoundHandler(req, res, next)` | Forwards unmatched routes as a `404` `AppError`. |
| `errorHandler` | `errorHandler(err, req, res, next)` | Normalizes `AppError`, `ZodError`, JWT errors, and unexpected exceptions into `{ success: false, data, message }`. |

---

## 4. Domain Enums

- **`UserRole`**: `STUDENT` | `COMPANY` | `SUPER_ADMIN`
- **`VerificationStatus`**: `UNVERIFIED` | `PENDING_REVIEW` | `VERIFIED` | `REJECTED`
- **`AcademicLevel`**: `LICENCE_1` | `LICENCE_2` | `LICENCE_3` | `MASTER_1` | `MASTER_2` | `ENGINEERING_CYCLE` | `PHD_DOCTORATE` | `OTHER`
- **`ProposalApprovalStatus`**: `DRAFT` | `PENDING_APPROVAL` | `APPROVED_LIVE` | `REJECTED` | `ARCHIVED`
- **`TaskRequestStatus`**: `DRAFT` | `PENDING_REVIEW` | `APPROVED_ACTIVE` | `MATCHING_IN_PROGRESS` | `ALLOCATED_IN_PROGRESS` | `COMPLETED` | `CANCELLED`
- **`ApplicationStatus`**: `SUBMITTED` | `REVIEWED_BY_ADMIN` | `SHORTLISTED` | `REJECTED` | `CONVERTED_TO_DEAL`
- **`DealStatus`**: `SUBMITTED` | `UNDER_ADMIN_REVIEW` | `SHORTLISTED` | `MATCHED_CONNECTED` | `IN_PROGRESS` | `DELIVERABLE_SUBMITTED` | `COMPLETED_COMMISSION_COLLECTED` | `DISPUTED` | `CANCELLED`
- **`CommissionPaymentStatus`**: `PENDING_INVOICE` | `INVOICED` | `CLIENT_PAID` | `STUDENT_DISBURSED` | `FULLY_SETTLED`

---

## 5. Endpoints Catalog

### 5.1 System & Health

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | — | Server status, uptime, timestamp, environment, and API version | Implemented |

---

### 5.2 Authentication (`/api/auth`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `validate(registerSchema)` | Register a `STUDENT` or `COMPANY` account (creates initial `PENDING_REVIEW` profile & `anonymousCode`) | Planned |
| `POST` | `/api/auth/login` | Public | `validate(loginSchema)` | Authenticate with email/password and issue access + refresh JWT tokens | Planned |
| `POST` | `/api/auth/refresh` | Public | `validate(refreshSchema)` | Exchange a valid refresh token for a new access token | Planned |
| `POST` | `/api/auth/logout` | Authenticated | `authenticate` | Invalidate current refresh token / session | Planned |
| `GET` | `/api/auth/me` | Authenticated | `authenticate` | Get current user account and attached `studentProfile` or `companyProfile` | Planned |
| `PATCH` | `/api/auth/change-password` | Authenticated | `authenticate`, `validate(changePasswordSchema)` | Update current user's password | Planned |

---

### 5.3 Public Anonymized Catalogs (`/api/catalog`) — *Privacy Shield Enforced*

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/catalog/talent` | Public | `validate(catalogTalentQuerySchema)` | List verified students using `AnonymizedStudentDTO` (`anonymousCode`, `university`, `major`, `academicLevel`, `skills`, `weeklyAvailability`, `internalAdminRating`; zero PII) | Planned |
| `GET` | `/api/catalog/tasks` | Public | `validate(catalogTasksQuerySchema)` | List approved public tasks (`isPubliclyVisible: true`) using `AnonymizedTaskDTO` (`referenceCode`, `industry`, `companySize`, `requiredSkills`, `proposedBudget`; zero company PII) | Planned |
| `GET` | `/api/catalog/proposals` | Public | `validate(catalogProposalsQuerySchema)` | List live student micro-service proposals (`approvalStatus: APPROVED_LIVE`, `isLiveInCatalog: true`) with anonymized student handle | Planned |

---

### 5.4 Student Portal (`/api/student`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/student/profile` | `STUDENT` | `authenticate`, `authorize('STUDENT')` | Get own full student profile and verification status | Planned |
| `PUT` | `/api/student/profile` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(studentProfileSchema)` | Update academic credentials, skills, portfolio links, weekly availability, and verification document URL | Planned |
| `GET` | `/api/student/proposals` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(paginationQuerySchema)` | List own `StudentServiceProposal` offerings | Planned |
| `POST` | `/api/student/proposals` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(createProposalSchema)` | Submit a new micro-service proposal (`PENDING_APPROVAL`) | Planned |
| `PATCH` | `/api/student/proposals/:id` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(updateProposalSchema)` | Edit a draft/pending service proposal | Planned |
| `DELETE` | `/api/student/proposals/:id` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(idParamSchema)` | Archive/delete own proposal | Planned |
| `POST` | `/api/student/tasks/:taskId/apply` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(applyTaskSchema)` | Submit a `TaskApplication` pitch to Admin for an approved task | Planned |
| `GET` | `/api/student/applications` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(paginationQuerySchema)` | Track submitted applications (`SUBMITTED`, `REVIEWED_BY_ADMIN`, `SHORTLISTED`, `REJECTED`, `CONVERTED_TO_DEAL`) | Planned |
| `GET` | `/api/student/deals` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(paginationQuerySchema)` | List brokered `MatchmakingDeal` records assigned to the student | Planned |
| `GET` | `/api/student/deals/:id` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(idParamSchema)` | View deal details and Deal Room facilitation logs (`isInternalNote: false` only) | Planned |
| `POST` | `/api/student/deals/:id/messages` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(dealMessageSchema)` | Post a facilitation message in the Deal Room | Planned |
| `PATCH` | `/api/student/deals/:id/deliverable` | `STUDENT` | `authenticate`, `authorize('STUDENT')`, `validate(submitDeliverableSchema)` | Submit final deliverable link/notes (`DELIVERABLE_SUBMITTED`) | Planned |

---

### 5.5 Company Portal (`/api/company`)

| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/company/profile` | `COMPANY` | `authenticate`, `authorize('COMPANY')` | Get own company profile and verification status | Planned |
| `PUT` | `/api/company/profile` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(companyProfileSchema)` | Update company name, contact person, website, industry, and company size | Planned |
| `GET` | `/api/company/tasks` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(paginationQuerySchema)` | List own submitted `CompanyTaskRequest` items | Planned |
| `POST` | `/api/company/tasks` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(createTaskRequestSchema)` | Submit a new micro-task request via the Task Wizard (`PENDING_REVIEW`, auto-generates `TSK-xxxx`) | Planned |
| `PATCH` | `/api/company/tasks/:id` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(updateTaskRequestSchema)` | Update a draft/pending task request | Planned |
| `DELETE` | `/api/company/tasks/:id` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(idParamSchema)` | Cancel a task request | Planned |
| `POST` | `/api/company/match-requests` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(requestTalentMatchSchema)` | Request Admin brokerage match with an anonymized student (`anonymousCode`) | Planned |
| `GET` | `/api/company/deals` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(paginationQuerySchema)` | List brokered `MatchmakingDeal` records for the company | Planned |
| `GET` | `/api/company/deals/:id` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(idParamSchema)` | View deal details and Deal Room facilitation logs (`isInternalNote: false` only) | Planned |
| `POST` | `/api/company/deals/:id/messages` | `COMPANY` | `authenticate`, `authorize('COMPANY')`, `validate(dealMessageSchema)` | Post a facilitation message in the Deal Room | Planned |

---

### 5.6 Super-Admin Command Center (`/api/admin`)

#### Overview & CRM Vetting
| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/admin/overview` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')` | Executive metrics (total invoiced, total commission, active deals/escrows, pending vettings, pending tasks) | Planned |
| `GET` | `/api/admin/students` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminListStudentsSchema)` | Full unmasked Student CRM (search by name/code/university/skills, filter by `academicLevel` & `verificationStatus`) | Planned |
| `PATCH` | `/api/admin/students/:id/vet` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(vetStudentSchema)` | Approve/reject student verification, set `internalAdminRating` (1.0–5.0), and save private `adminNotes` | Planned |
| `GET` | `/api/admin/companies` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminListCompaniesSchema)` | Full unmasked Company CRM | Planned |
| `PATCH` | `/api/admin/companies/:id/verify` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(verifyCompanySchema)` | Verify/reject company account and update `reliabilityScore` | Planned |

#### Moderation Queues (Tasks, Proposals, Applications)
| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/admin/tasks` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminListTasksSchema)` | List all `CompanyTaskRequest` submissions | Planned |
| `PATCH` | `/api/admin/tasks/:id/moderate` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(moderateTaskSchema)` | Approve/edit/reject task, calibrate `proposedBudget`, toggle `isPubliclyVisible`, and add `adminCuratedNotes` | Planned |
| `GET` | `/api/admin/proposals` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(paginationQuerySchema)` | List `StudentServiceProposal` queue | Planned |
| `PATCH` | `/api/admin/proposals/:id/moderate` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(moderateProposalSchema)` | Set `approvalStatus` (`APPROVED_LIVE` / `REJECTED`), `isLiveInCatalog`, and `adminFeedback` | Planned |
| `GET` | `/api/admin/applications` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminListApplicationsSchema)` | List student `TaskApplication` pitches | Planned |
| `PATCH` | `/api/admin/applications/:id/review` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(reviewApplicationSchema)` | Score (`adminReviewScore` 1–10), shortlist, or reject a task application | Planned |

#### Smart Matching, Kanban Deals & Deal Room
| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/admin/tasks/:taskId/smart-matches` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(taskIdParamSchema)` | Compute and return top 5 ranked students with match score breakdown (skills, academic level, rating, availability) | Planned |
| `GET` | `/api/admin/deals` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminListDealsSchema)` | List all `MatchmakingDeal` records grouped/filtered for the Kanban pipeline | Planned |
| `POST` | `/api/admin/deals` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(createDealSchema)` | Create a new `MatchmakingDeal` (`DL-YYYY-xxxx`) linking task, student, agreed budget, student payout, and auto-creating ledger entry | Planned |
| `PATCH` | `/api/admin/deals/:id/status` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(updateDealStatusSchema)` | Move deal across Kanban columns (`SUBMITTED` → `COMPLETED_COMMISSION_COLLECTED`) and update dates/notes | Planned |
| `GET` | `/api/admin/deals/:id/logs` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(idParamSchema)` | Get full Deal Room `DealFacilitationLog` thread (including `isInternalNote: true`) | Planned |
| `POST` | `/api/admin/deals/:id/logs` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminDealLogSchema)` | Post a mediated handoff message or internal admin-only note | Planned |

#### Manual Commission & Settlement Ledger
| Method | Endpoint | Access | Middlewares | Description | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/admin/ledger` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(adminListLedgerSchema)` | List `CommissionLedgerEntry` records with gross amount, student payout, commission margin, and settlement status | Planned |
| `PATCH` | `/api/admin/ledger/:dealId` | `SUPER_ADMIN` | `authenticate`, `authorize('SUPER_ADMIN')`, `validate(updateLedgerSchema)` | Record invoice reference, payment received date, student disbursement reference, and transition `CommissionPaymentStatus` | Planned |

---

## 6. Standard HTTP Status Codes

| Code | Meaning | Typical Cause |
| --- | --- | --- |
| `200` | OK | Successful `GET`, `PATCH`, `PUT`, or `DELETE` |
| `201` | Created | Resource successfully created via `POST` |
| `400` | Bad Request | Zod validation failure or malformed JSON payload |
| `401` | Unauthorized | Missing, invalid, or expired JWT token / invalid credentials |
| `403` | Forbidden | Authenticated user lacks required role (`authorize(role)`) or deal ownership |
| `404` | Not Found | Unknown route or non-existent resource |
| `409` | Conflict | Duplicate email, duplicate task application, or invalid deal state transition |
| `500` | Internal Server Error | Unhandled server exception |
