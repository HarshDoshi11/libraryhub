import express from "express";
import fs from "fs";
import cors from "cors";
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Load JSON data
let data = JSON.parse(fs.readFileSync("data.json", "utf-8"));
let users = data.users;
let books = data.books;
let loans = data.loans;

// Routes
app.get("/", (req, res) => res.send("📚 Library API running"));

// Get all books
app.get("/api/books", (req, res) => res.json(books));

// Register user
app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;
  if (users.find(u => u.email === email))
    return res.status(400).json({ msg: "User already exists" });
  let newUser = { id: users.length + 1, name, email, password };
  users.push(newUser);
  fs.writeFileSync("data.json", JSON.stringify({ users, books, loans }, null, 2));
  res.json(newUser);
});

// Login
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  let user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(400).json({ msg: "Invalid credentials" });
  res.json(user);
});

// Borrow a book
app.post("/api/borrow/:id", (req, res) => {
  const { userId } = req.body;
  let book = books.find(b => b.id == req.params.id);
  if (!book || !book.available) return res.status(400).json({ msg: "Not available" });

  // Prevent double borrow
  let activeLoan = loans.find(l => l.bookId == book.id && l.userId == userId && !l.returned);
  if (activeLoan) return res.status(400).json({ msg: "Already borrowed this book" });

  book.available = false;
  let dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 15);
  loans.push({ userId, bookId: book.id, dueDate, returned: false, fine: 0 });
  fs.writeFileSync("data.json", JSON.stringify({ users, books, loans }, null, 2));
  res.json({ msg: "Borrowed", book });
});

// Return a book
app.post("/api/return/:id", (req, res) => {
  const { userId } = req.body;
  let loan = loans.find(l => l.bookId == req.params.id && l.userId == userId && !l.returned);
  if (!loan) return res.status(400).json({ msg: "No active loan" });

  loan.returned = true;
  let today = new Date();
  if (today > new Date(loan.dueDate)) {
    const daysLate = Math.ceil((today - new Date(loan.dueDate)) / (1000 * 60 * 60 * 24));
    loan.fine = daysLate * 5;
  }
  let book = books.find(b => b.id == loan.bookId);
  book.available = true;
  fs.writeFileSync("data.json", JSON.stringify({ users, books, loans }, null, 2));
  res.json({ msg: "Returned", fine: loan.fine });
});

// Renew
app.post("/api/renew/:id", (req, res) => {
  const { userId } = req.body;
  let loan = loans.find(l => l.bookId == req.params.id && l.userId == userId && !l.returned);
  if (!loan) return res.status(400).json({ msg: "No active loan" });

  loan.dueDate = new Date(new Date(loan.dueDate).setDate(new Date(loan.dueDate).getDate() + 15));
  fs.writeFileSync("data.json", JSON.stringify({ users, books, loans }, null, 2));
  res.json({ msg: "Renewed", newDue: loan.dueDate });
});

app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
