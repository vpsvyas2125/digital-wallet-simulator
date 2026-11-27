# Digital Wallet Simulator

Every student in the class list has their own wallet; pick the account holder at the top. Simulates deposits, withdrawals, transfers, wallet balance and transaction history. No real payments.

**Stack:** HTML, CSS, JavaScript (frontend) + Node.js (built-in `http` module, no npm install needed). Data is saved in `data.json`.

## Project team
| Name | Enrollment No. |
|---|---|
| SARVA PRAKASH | TU6251210211074 |
| SATHISH BABU M | TU6251210211076 |
| SINGIREDDY SUBBA REDDY | TU6251210211078 |
| SUNIL KUMAR N | TU6251210211080 |
| THARSHINI M | TU6251210211083 |
| THARUN ADHTIYA R | TU6251210211084 |

## Run
```bash
node server.js
# open http://localhost:3000
```

## API
| Method | Route | Body |
|---|---|---|
| GET | /api/wallet?user=id | – |
| GET | /api/transactions?user=id | – |
| POST | /api/deposit | `{user, amount, note}` |
| POST | /api/withdraw | `{user, amount, note}` |
| POST | /api/transfer | `{user, to, amount, note}` |
| POST | /api/reset | – |

Validation: amount must be > 0, withdrawals/transfers can't exceed the balance.
