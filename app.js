const API = "http://localhost:5000/api";

let books = [];
let currentUser = null;

// --- Page Navigation ---
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  if (id === "catalog") fetchBooks();
  if (id === "home") renderCarousel();
}

// --- Auth ---
function register() {
  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  fetch(`${API}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.msg) {
      document.getElementById("authMsg").innerText = "⚠️ " + data.msg;
    } else {
      document.getElementById("authMsg").innerText = "✅ Registered! Now login.";
    }
  });
}

function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  fetch(`${API}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  })
  .then(res => res.json())
  .then(user => {
    if (user.msg) {
      document.getElementById("authMsg").innerText = "❌ Invalid credentials!";
    } else {
      currentUser = user;
      alert("✅ Logged in as " + user.name);
      showPage("catalog");
    }
  });
}

// --- Fetch Books ---
function fetchBooks() {
  fetch(`${API}/books`)
    .then(res => res.json())
    .then(data => {
      books = data;
      renderCatalog();
      renderCarousel();
    });
}

// --- Catalog ---
function renderCatalog() {
  const container = document.getElementById("books");
  
  container.innerHTML = books.map(book => `
    
    <div class="bg-gray-800 p-3 rounded-lg shadow-lg hover:scale-105 transition">
      <div class="w-32 h-48 mx-auto overflow-hidden">
        <img src="${book.cover}" class="w-full h-full object-cover">
      </div>
      <h3 class="mt-3 font-bold text-sm">${book.title}</h3>
      <p class="text-xs text-gray-400">${book.author}</p>
      <p class="text-xs ${book.available ? "text-green-400" : "text-red-400"}">${book.available ? "Available" : "Borrowed"}</p>
      <div class="mt-2 space-x-1">
        <button onclick="borrow(${book.id})" class="px-2 py-1 bg-emerald-500 text-xs rounded">Borrow</button>
        <button onclick="returnBook(${book.id})" class="px-2 py-1 bg-red-500 text-xs rounded">Return</button>
        <button onclick="renewBook(${book.id})" class="px-2 py-1 bg-yellow-500 text-xs rounded">Renew</button>
        <button onclick="readBook(${book.id})" class="px-2 py-1 bg-blue-500 text-xs rounded">Read</button>
      </div>
    </div>
  `).join("");
}

// --- Borrow ---
function borrow(id) {
  if (!currentUser) return alert("⚠️ Login first!");
  fetch(`${API}/borrow/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: currentUser.id })
  })
  .then(res => res.json())
  .then(msg => {
    alert(msg.msg);
    fetchBooks();
  });
}

// --- Return ---
function returnBook(id) {
  if (!currentUser) return alert("⚠️ Login first!");
  fetch(`${API}/return/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: currentUser.id })
  })
  .then(res => res.json())
  .then(msg => {
    alert(`📘 Returned. Fine: ₹${msg.fine || 0}`);
    fetchBooks();
  });
}

// --- Renew ---
function renewBook(id) {
  if (!currentUser) return alert("⚠️ Login first!");
  fetch(`${API}/renew/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: currentUser.id })
  })
  .then(res => res.json())
  .then(msg => {
    if (msg.msg === "No active loan") {
      alert("⚠️ You don't have this book borrowed.");
    } else {
      alert("🔄 Renewed! New due: " + new Date(msg.newDue).toDateString());
    }
    fetchBooks();
  });
}

// --- Featured Carousel (first 4 books only) ---
function renderCarousel() {
  const container = document.getElementById("carousel");
  if (!container) return;
  const featuredBooks = books.slice(0, 4);
  container.innerHTML = featuredBooks.map(book => `
    <div class="min-w-[150px] bg-gray-800 rounded-lg shadow hover:scale-105 transition">
      <img src="${book.cover}" class="w-full h-48 object-cover rounded-t">
      <div class="p-2 text-center">
        <p class="font-bold text-sm">${book.title}</p>
        <button onclick="readBook(${book.id})" class="mt-2 px-2 py-1 bg-blue-500 text-xs rounded">Read</button>
      </div>
    </div>
  `).join("");
}

// --- PDF Modal ---
function readBook(id) {
  const book = books.find(b => b.id === id);
  document.getElementById("pdfFrame").src = book.pdfUrl;
  document.getElementById("pdfModal").classList.remove("hidden");
}
function closeModal() {
  document.getElementById("pdfModal").classList.add("hidden");
}

// Init
fetchBooks();
