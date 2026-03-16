# LeaveFlow

A role-based leave request management system built with NestJS and PostgreSQL. Supports a hierarchical approval workflow where requests flow from employee → manager → HR, with document and signature uploads for emergency leaves.

## Tech Stack

- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL (Docker)
- **ORM:** Prisma
- **Auth:** JWT + Passport
- **File Uploads:** Multer
- **API Docs:** Swagger

## Features

- JWT authentication with role-based access control (Employee, Manager, HR)
- Hierarchical approval workflow (Employee → Manager → HR)
- Top-level managers skip manager phase and go directly to HR
- Emergency leaves require document and signature uploads
- Full approval history log via approval events
- Leave balance tracking per employee per year
- Static file serving for uploaded documents and signatures

## Prerequisites

- Node.js
- Docker Desktop (for PostgreSQL)

## Getting Started

**1. Clone the repository**
```bash
git clone https://github.com/Varunesh07/LeaveFlow.git
cd LeaveFlow
```

**2. Install dependencies**
```bash
npm install
```

**3. Set up environment variables**

Create a `.env` file in the root:
```env
DATABASE_URL="postgresql://your_user:your_password@localhost:5432/leaveRequestdb"
JWT_SECRET="your_secret_key"
```

**4. Start PostgreSQL with Docker**
```bash
docker-compose up -d
```

**5. Run database migrations**
```bash
npx prisma migrate dev
```

**6. Seed the database**
```bash
npx prisma db seed
```

**7. Start the server**
```bash
npm run start:dev
```

API will be running at `http://localhost:3000`
Swagger docs at `http://localhost:3000/api`

## Project Structure
```
src/
├── prisma/          # Prisma service and module
├── auth/            # Authentication (login, JWT strategy)
├── users/           # Users module
├── requests/        # Leave requests module
└── common/          # Guards, decorators, filters
```

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Login and get JWT token |

### Users
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/users` | HR, Manager |
| GET | `/users/:id` | All roles (scoped) |

### Requests
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/requests` | All roles |
| GET | `/requests` | All roles (scoped) |
| GET | `/requests/:id` | All roles (scoped) |
| PATCH | `/requests/:id` | Employee (when RETURNED) |
| PATCH | `/requests/:id/manager` | Manager |
| PATCH | `/requests/:id/hr` | HR |

## Seeded Test Accounts

All accounts use password: `password123`

| Email | Role |
|-------|------|
| c1@company.com | Top Level Manager |
| b1@company.com | Mid Level Manager |
| a1@company.com | Low Level Manager |
| emp1@company.com | Employee |
| hr1@company.com | HR |

