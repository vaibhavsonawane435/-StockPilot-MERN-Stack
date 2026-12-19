# StockPilot

**Smart Inventory and Stock Management System**

StockPilot is a full-stack MERN application for managing an inventory workspace. It provides account access, product and category management, stock movements, immutable movement history, dashboard analytics, and inventory reports.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Configuration](#environment-configuration)
- [MongoDB Configuration](#mongodb-configuration)
- [Running the Application](#running-the-application)
- [API Overview](#api-overview)
- [Testing](#testing)
- [Screenshots and Demonstration](#screenshots-and-demonstration)
- [Known Limitations](#known-limitations)
- [AI Development Experience](#ai-development-experience)
- [Security Notes](#security-notes)

## Features

- User registration and login with password hashing and JWT authentication
- Role-based authorization for administrative deletion operations
- Product catalog with search, category filtering, sorting, and pagination
- Category creation and management
- Stock receipts, removals, and adjustments
- Stock movement history with quantity snapshots and actor information
- Inventory value, low-stock, out-of-stock, and recent-activity dashboard metrics
- Inventory charts and report data
- Protected frontend routes and centralized API error handling
- Request validation and duplicate-record handling
- Transactional stock writes and category/product deletion checks

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Axios, React Hook Form, Zod, Tailwind CSS, Recharts |
| Backend | Node.js, Express, Mongoose, MongoDB, JWT, bcrypt |
| Validation and Security | Zod, Helmet, CORS, express-rate-limit |
| Testing | Jest, Supertest, Vitest, React Testing Library |
| Development | ESLint, Prettier, npm workspaces, Docker Compose |

## Project Architecture

The React frontend communicates with a REST API over HTTP. The Express backend separates routing, middleware, controllers, services, validation schemas, Mongoose models, and configuration.

```mermaid
flowchart LR
    Browser[React Frontend] -->|REST and Bearer JWT| API[Express API]
    API --> Auth[Authentication and Authorization]
    API --> Validation[Request Validation]
    Auth --> Controllers[Controllers]
    Validation --> Controllers
    Controllers --> Services[Inventory and Analytics Services]
    Services --> Models[Mongoose Models]
    Models --> Mongo[(MongoDB Replica Set)]
```

Stock changes and movement records are designed to be committed together with MongoDB transactions. The server also prevents deletion of products with remaining quantity and categories that still contain products.

## Project Structure

```text
StockPilot/
├── client/
│   ├── dev/                 # Isolated local review workspace
│   ├── src/
│   │   ├── components/      # Shared layout and UI components
│   │   ├── context/         # Authentication and notification state
│   │   ├── pages/           # Application screens
│   │   ├── services/        # Axios API client
│   │   └── test-setup.js
│   ├── .env.example
│   └── package.json
├── server/
│   ├── dev/                 # Local smoke and database helpers
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── middleware/      # Authentication, authorization, and errors
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # REST route definitions
│   │   ├── services/        # Inventory and analytics operations
│   │   ├── utils/           # Shared HTTP utilities
│   │   └── validators/      # Zod request schemas
│   ├── tests/               # Backend integration tests
│   ├── .env.example
│   └── package.json
├── postman/                 # Postman API collection
├── compose.yaml             # Local MongoDB replica set
├── CODE0_USAGE.md           # Code0 evidence template
├── TESTING.md               # Existing verification record
└── package.json             # Root workspace scripts
```

## Prerequisites

- Node.js 22.12 or newer
- npm
- MongoDB running locally as a replica set, or a MongoDB Atlas replica-set connection
- Docker Desktop or Docker Engine if using Docker Compose

## Installation

Clone the repository and install all workspace dependencies from the project root:

```bash
git clone <repository-url>
cd <repository-directory>
npm ci
```

Replace `<repository-url>` and `<repository-directory>` with the actual repository values before running the commands.

## Environment Configuration

Create local environment files from the provided examples:

```bash
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

For a POSIX shell, use:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Backend variables

| Variable | Description |
| --- | --- |
| `PORT` | Express listening port. Defaults to `5000`. |
| `MONGODB_URI` | MongoDB replica-set connection string. |
| `JWT_SECRET` | Secret used to sign and verify JWTs. Must contain at least 32 characters. |
| `CLIENT_URL` | Allowed frontend origin for CORS. |
| `REGISTRATION_CODE` | Optional locally and required when `NODE_ENV=production`. |
| `TRUST_PROXY_HOPS` | Number of trusted reverse-proxy hops. Use `0` for direct local execution. |

Generate a local JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend variable

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend API base URL, including `/api`. |

Never commit `.env` files or replace environment examples with real credentials.

## MongoDB Configuration

MongoDB transactions require a replica set. Do not use a standalone MongoDB instance for stock transaction testing.

### Docker Compose

From the project root:

```bash
docker compose up -d
```

The included Compose configuration starts MongoDB on `127.0.0.1:27017` and initializes replica set `rs0`.

Use this backend value in `server/.env`:

```text
MONGODB_URI=mongodb://localhost:27017/stockpilot?replicaSet=rs0
```

Stop the database while preserving its local volume:

```bash
docker compose down
```

### MongoDB Atlas

Create a replica-set Atlas database, allow access only from required development or hosting networks, and place the generated connection string in `server/.env` as `MONGODB_URI`. Store the real connection string only in local environment files or deployment secret settings.

## Running the Application

Start MongoDB first, then start both workspaces together:

```bash
npm run dev
```

This starts the Vite frontend and Express backend concurrently.

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Backend health endpoint: `http://localhost:5000/health`

Run each workspace separately:

```bash
npm run dev -w server
npm run dev -w client
```

For a temporary, populated local review workspace:

```bash
npm run review -w server
```

Stop review services with `Ctrl+C`. The review account and database are intended for local demonstration and testing; do not use review credentials in a production environment.

## API Overview

All data routes use `/api`. Protected routes require `Authorization: Bearer <token>`.

| Group | Methods | Example Routes | Purpose |
| --- | --- | --- | --- |
| Authentication | `POST` | `/api/auth/register`, `/api/auth/login` | Register or sign in |
| Current Account | `GET` | `/api/auth/me` | Return the authenticated account |
| Products | `GET`, `POST`, `PUT`, `DELETE` | `/api/products`, `/api/products/:id` | Manage product records |
| Categories | `GET`, `POST`, `PUT`, `DELETE` | `/api/categories`, `/api/categories/:id` | Manage categories |
| Stock | `POST`, `GET` | `/api/stock/in`, `/api/stock/out`, `/api/stock/adjust`, `/api/stock/movements` | Record and retrieve stock movements |
| Dashboard | `GET` | `/api/dashboard/stats`, `/api/dashboard/charts`, `/api/dashboard/recent-activity`, `/api/dashboard/alerts` | Retrieve dashboard metrics |
| Reports | `GET` | `/api/reports/inventory` | Retrieve inventory report data |

Product and stock requests are validated before controller logic executes. API errors use JSON responses with `success` and `message` fields. Successful responses include data in a consistent application-level response structure.

Import `postman/StockPilot.postman_collection.json` into Postman for example requests.

## Testing

Run the complete test suite:

```bash
npm test
```

Run workspace tests separately:

```bash
npm run test -w server
npm run test -w client
```

Run linting and a production frontend build:

```bash
npm run lint
npm run build
```

Backend integration tests start a disposable replica-set environment. A local MongoDB binary or the test helper's supported binary download may be required. The existing verification record and command outcomes are documented in [TESTING.md](TESTING.md). Re-run tests after environment or dependency changes before reporting assessment results.

Additional repository scripts include:

```bash
npm run smoke -w server
npm run promote -w server -- <email>
```

## Screenshots and Demonstration

Screenshots or a short demonstration video should be added before public submission only after they have been captured from the final application.

Suggested demonstration locations:

- Registration and login
- Dashboard overview
- Product and category management
- Stock receipt, removal, and adjustment
- Movement history
- Inventory report
- Validation and error states

No deployment URL or screenshot is included until verified demo evidence is available. Store approved screenshots in a documented `screenshots/` directory and link them here, or embed them after adding them to the repository.

## Known Limitations

- MongoDB must run as a replica set for stock transactions.
- A single shared workspace is used; the project does not implement tenant isolation.
- The JWT lifecycle is stateless and does not include token revocation.
- Currency and reporting configuration are currently limited rather than fully configurable.
- Browser compatibility, mobile layouts, accessibility, and deployment environments should receive final verification for a production release.
- Review credentials are local demonstration accounts and must not be reused in production.

## AI Development Experience

StockPilot documentation does not claim any AI assistance unless that assistance has been independently performed and verified.

The [CODE0_USAGE.md](CODE0_USAGE.md) file is a professional template for recording five activities:

1. Project architecture understanding and code review
2. Backend API validation and error handling
3. MongoDB schema and database operation review
4. Frontend and backend integration debugging
5. Automated test generation and bug fixing

The template records prompts, Code0 assistance, accepted or modified changes, independent verification, testing, and final outcomes. It must be completed only from real Code0 transcript and repository evidence.

## Security Notes

- `.env` and nested environment files are ignored by Git.
- `.env.example` files contain variable names and safe placeholders only.
- Real MongoDB connection strings and JWT secrets must remain outside source control.
- The production registration code should be supplied through deployment secret settings.
- Test and review secrets are fixtures or local demonstration values, not production credentials.
