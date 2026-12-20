# Splitwell: shared expenses, settled

A MERN app for splitting expenses in groups and settling up with the fewest payments.

## Features
- JWT auth, groups, member invites by email
- Equal / exact / percentage splits, all in integer paise
- Live balances computed with MongoDB aggregation
- Greedy debt-simplification: at most n-1 payments per group
- Paginated history, delete, one-click "Mark as paid"

## Tech
MongoDB + Mongoose, Express 4, React 18 (Vite), Node 18+, zod, JWT, bcryptjs, Jest.

## Architecture
```
client (React, Vite) --/api--> server (Express)
                                 routes -> middleware (auth, validate) -> controllers -> services/utils -> models -> MongoDB
```
See `ROADMAP.md` for design decisions and the algorithm.

## Setup
```bash
git clone <your-repo-url> && cd expense-splitter

# Backend
cd server && cp .env.example .env     # set MONGO_URI and JWT_SECRET
npm install && npm run dev            # http://localhost:5000

# Frontend (new terminal)
cd client && npm install && npm run dev   # http://localhost:5173
```

## Tests
```bash
cd server && npm test
```

## API
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Auth, returns `{ token, user }` |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/groups` | List / create groups |
| GET | `/api/groups/:groupId` | Group with members |
| POST | `/api/groups/:groupId/members` | Add member by email |
| GET/POST | `/api/groups/:groupId/expenses` | List (paginated) / add expense |
| DELETE | `/api/groups/:groupId/expenses/:expenseId` | Delete |
| GET | `/api/groups/:groupId/balances` | Net balances and suggested settlements |
| POST | `/api/groups/:groupId/payments` | Record a settle-up payment |

## Screenshots
_Add screenshots / demo link here._

## AI development experience (Code0)
_Add 3-5 entries using the template in ROADMAP.md._

## Known limitations
_Copy from ROADMAP.md and edit to match reality._
