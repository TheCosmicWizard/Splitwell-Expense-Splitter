# Splitwell: 24-hour roadmap

**Problem:** friends sharing costs lose track of who paid and who owes whom, and settle with many confusing transfers.
**Solution:** groups + shared expenses + a settlement engine that reduces everyone's balances to the fewest payments.

## Build order (about 20 working hours, 4 hours buffer)

| Hours | Phase | Done when | Good Code0 task |
|---|---|---|---|
| 0-1 | Setup: repo, `server/` + `client/`, MongoDB Atlas or local, `.env` | `GET /api/health` returns ok | Scaffold Express app and folder structure |
| 1-3 | Auth: register, login, JWT, `requireAuth` | Can register and fetch `/auth/me` | Review auth flow for security gaps |
| 3-5 | Groups: create, list, add member by email, `requireGroupMember` | Non-members get 404 | |
| 5-8 | Expenses + money utils: equal / exact / percent splits | Splits always sum to total | Generate edge-case tests for `computeSplits` |
| 8-10 | Balances (aggregation) + `simplifyDebts` + payments | Balances sum to 0, settle-up zeroes everyone | Debug a rounding or sign bug |
| 10-11 | Unit tests (`npm test`), Postman/curl pass of every endpoint | All green | Write Supertest integration tests |
| 11-16 | React: auth, groups list, group page, expense form, balances | Full flow works in browser | Build `ExpenseForm` validation, refactor |
| 16-18 | Error and empty states, loading states, mobile check | No unhandled errors | Refactor repeated error handling |
| 18-21 | README, screenshots, 1-2 min screen recording, Known Limitations | Public repo is complete | |
| 21-24 | Buffer: re-read every file so you can explain it | You can answer the Q&A below | |

## Feature list

**Must have (ships first)**
- Register / login (bcrypt + JWT), protected routes
- Create groups, add members by email, member-only access
- Add expenses: split equally, by exact amounts, or by percentage
- Per-member balances ("gets back" / "owes")
- Settle-up suggestions (minimum-ish payments) and "Mark as paid"
- Expense history with pagination and delete (balances recompute)

**Nice to have (only if time remains)**
- Edit expense, expense categories, CSV export
- Group-level currency, receipts upload
- Activity feed, email invites for unregistered users

## Key design decisions (your talking points)

1. **Money as integer paise.** Floats cause `0.1 + 0.2` drift. Every amount is an integer; display converts at the edge.
2. **Largest-remainder allocation.** Rs 100 / 3 gives 33.33, 33.33, 33.34, and the parts always sum exactly to the total.
3. **Payments are expenses.** A settle-up is an `Expense` of `type: 'payment'` with one split, so balance maths (`paid - owed`) has no special cases.
4. **Balances computed in MongoDB.** Two `$group` pipelines (paid and owed) run in parallel using the `{group, date}` index. Nothing is loaded into Node.
5. **Greedy debt simplification.** Sort debtors and creditors, two-pointer match. O(n log n), at most n-1 payments. Finding the true minimum is NP-hard (reduces to partitioning balances into the most zero-sum subsets), so greedy is the practical standard.
6. **Authorization, not just authentication.** `requireGroupMember` returns 404 for non-members, so group existence is not leaked.
7. **Validation at the boundary (zod), one error handler.** Controllers throw `ApiError`; the handler maps zod, Cast, and duplicate-key errors to clean responses.

## Likely interview questions

- Why integers instead of decimals? What if the group uses a currency with 3 decimals?
- Walk me through `simplifyDebts` on `{A:-700, B:-300, C:500, D:400, E:100}`.
- Why is the optimal solution NP-hard, and how could you improve on greedy? (Hint: find zero-sum subsets first, then settle each independently.)
- Why one collection for expenses and payments?
- How would you prevent two users editing the same expense at once? (Optimistic concurrency with `__v`.)
- What breaks at 1M expenses in one group? (Pre-computed running balances, caching.)

## Code0 log template (README requirement, 3-5 entries)

Fill these in honestly while you work. Each entry needs all four parts.

```
### 1. <Task, e.g. Generating edge-case tests for computeSplits>
- What I asked Code0:
- How it helped:
- What I verified myself (ran tests, read the diff, checked edge cases):
- What I changed or rejected:
- Outcome:
```

Suggested tasks: (1) scaffold folder structure, (2) Supertest integration tests, (3) `ExpenseForm` validation, (4) debugging a failing balance, (5) refactoring error handling.

## Known limitations (copy into README, edit to match reality)
- Members must already have an account; no email invites.
- Expenses cannot be edited, only deleted and re-added.
- Single currency (INR); no real-time sync between users.
- Integration tests with `mongodb-memory-server` still to be added.
- Token stored in `localStorage` (XSS trade-off); httpOnly cookie would be stronger.
