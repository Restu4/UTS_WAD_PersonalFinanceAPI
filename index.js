// index.js
// UTS — Personal Finance API
// Web Advanced Development
//
// Nama: M. Restu
// NIM: Isi NIM kamu

const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();
const PORT = 3000;

app.use(express.json());

// ════════════════════════════════════════════════════════════
//  SOAL 1 — WALLET ENDPOINTS
// ════════════════════════════════════════════════════════════

// 1a. GET /wallets
app.get("/wallets", async (req, res) => {
  try {
    const wallets = await prisma.wallet.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(wallets);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 1b. POST /wallets
app.post("/wallets", async (req, res) => {
  try {
    const { name, currency } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "name wajib diisi" });
    }

    const wallet = await prisma.wallet.create({
      data: { name: name.trim(), currency: currency || "IDR" },
    });
    res.status(201).json(wallet);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 1c. DELETE /wallets/:id
app.delete("/wallets/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet) {
      return res.status(404).json({ error: "Wallet tidak ditemukan" });
    }

    // Hapus transaksi dulu, baru hapus wallet
    await prisma.transaction.deleteMany({ where: { walletId: id } });
    await prisma.wallet.delete({ where: { id } });

    res.status(204).send();
  } catch (e) {
    if (e.code === "P2025")
      return res.status(404).json({ error: "Wallet tidak ditemukan" });
    res.status(500).json({ error: e.message });
  }
});

// ════════════════════════════════════════════════════════════
//  SOAL 2 — TRANSACTION ENDPOINTS
// ════════════════════════════════════════════════════════════

// 2a. GET /wallets/:id/transactions
app.get("/wallets/:id/transactions", async (req, res) => {
  try {
    const walletId = parseInt(req.params.id);

    const wallet = await prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) {
      return res.status(404).json({ error: "Wallet tidak ditemukan" });
    }

    const transactions = await prisma.transaction.findMany({
      where: { walletId },
      orderBy: { date: "desc" },
    });
    res.json(transactions);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2b. POST /wallets/:id/transactions
app.post("/wallets/:id/transactions", async (req, res) => {
  try {
    const walletId = parseInt(req.params.id);

    const wallet = await prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) {
      return res.status(404).json({ error: "Wallet tidak ditemukan" });
    }

    const { amount, type, category, date, note } = req.body;

    // Validasi field wajib
    if (amount === undefined || !type || !category || !date) {
      return res.status(400).json({ error: "amount, type, category, dan date wajib diisi" });
    }

    // Validasi type
    if (type !== "income" && type !== "expense") {
      return res.status(400).json({ error: 'type harus "income" atau "expense"' });
    }

    // Validasi amount
    if (amount <= 0) {
      return res.status(400).json({ error: "amount harus lebih dari 0" });
    }

    const transaction = await prisma.transaction.create({
      data: {
        amount,
        type,
        category: category.trim(),
        date: new Date(date),
        note: note || null,
        walletId,
      },
    });
    res.status(201).json(transaction);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2c. DELETE /transactions/:id (with bonus)
app.delete("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: { wallet: { select: { name: true } } },
    });

    if (!transaction) {
      return res.status(404).json({ error: "Transaksi tidak ditemukan" });
    }

    await prisma.transaction.delete({ where: { id } });

    // Bonus: return deleted transaction with wallet name
    res.json({
      deleted: {
        id: transaction.id,
        amount: transaction.amount,
        type: transaction.type,
        category: transaction.category,
        note: transaction.note,
        date: transaction.date,
        walletId: transaction.walletId,
        createdAt: transaction.createdAt,
        wallet: { name: transaction.wallet.name },
      },
    });
  } catch (e) {
    if (e.code === "P2025")
      return res.status(404).json({ error: "Transaksi tidak ditemukan" });
    res.status(500).json({ error: e.message });
  }
});

// ════════════════════════════════════════════════════════════
//  SOAL 3 — BALANCE & SUMMARY
// ════════════════════════════════════════════════════════════

// 3a. GET /wallets/:id/balance
app.get("/wallets/:id/balance", async (req, res) => {
  try {
    const walletId = parseInt(req.params.id);

    const wallet = await prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) {
      return res.status(404).json({ error: "Wallet tidak ditemukan" });
    }

    const transactions = await prisma.transaction.findMany({
      where: { walletId },
    });

    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    res.json({
      walletId,
      walletName: wallet.name,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 3b. GET /wallets/:id/summary
app.get("/wallets/:id/summary", async (req, res) => {
  try {
    const walletId = parseInt(req.params.id);

    const wallet = await prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) {
      return res.status(404).json({ error: "Wallet tidak ditemukan" });
    }

    const transactions = await prisma.transaction.findMany({
      where: { walletId },
    });

    // Kelompokkan berdasarkan category
    const categoryMap = {};
    transactions.forEach((t) => {
      if (!categoryMap[t.category]) {
        categoryMap[t.category] = { income: 0, expense: 0, totalAmount: 0, count: 0 };
      }
      categoryMap[t.category].count++;
      categoryMap[t.category].totalAmount += t.amount;
      if (t.type === "income") {
        categoryMap[t.category].income++;
      } else {
        categoryMap[t.category].expense++;
      }
    });

    const summary = Object.entries(categoryMap).map(([category, data]) => ({
      category,
      count: data.count,
      totalAmount: data.totalAmount,
      avgAmount: parseFloat((data.totalAmount / data.count).toFixed(2)),
      types: { income: data.income, expense: data.expense },
    }));

    res.json({
      walletId,
      walletName: wallet.name,
      summary,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Start server ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Personal Finance API running on http://localhost:${PORT}`);
  console.log("");
  console.log("Endpoints:");
  console.log("  Wallets:");
  console.log("    GET    /wallets");
  console.log("    POST   /wallets");
  console.log("    DELETE /wallets/:id");
  console.log("");
  console.log("  Transactions:");
  console.log("    GET    /wallets/:id/transactions");
  console.log("    POST   /wallets/:id/transactions");
  console.log("    DELETE /transactions/:id");
  console.log("");
  console.log("  Balance & Summary:");
  console.log("    GET    /wallets/:id/balance");
  console.log("    GET    /wallets/:id/summary");
});
