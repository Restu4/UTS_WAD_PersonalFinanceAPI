# Personal Finance API

UTS Web Advanced Development — REST API untuk aplikasi personal finance sederhana.

## Tech Stack

- Node.js + Express
- Prisma ORM + SQLite

## Setup

```bash
npm install
npx prisma migrate dev --name init
node prisma/seed.js
npm start
```

Server running on `http://localhost:3000`

## Endpoints

### Wallets

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /wallets | List semua wallet (createdAt desc) |
| POST | /wallets | Buat wallet baru |
| DELETE | /wallets/:id | Hapus wallet + transaksinya |

### Transactions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /wallets/:id/transactions | List transaksi wallet (date desc) |
| POST | /wallets/:id/transactions | Tambah transaksi baru |
| DELETE | /transactions/:id | Hapus transaksi (+ deleted data) |

### Balance & Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /wallets/:id/balance | Hitung balance wallet |
| GET | /wallets/:id/summary | Ringkasan per kategori |

## Contoh Request

### POST /wallets

```json
{
  "name": "GoPay",
  "currency": "IDR"
}
```

### POST /wallets/:id/transactions

```json
{
  "amount": 75000,
  "type": "expense",
  "category": "food",
  "date": "2025-01-20",
  "note": "Makan siang"
}
```

## Author

M. Restu
