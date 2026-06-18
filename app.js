const INITIAL_ITEMS = [
  { id: "water", name: "Water", price: 50, stock: 3, icon: "💧", color: "#dceff1" },
  { id: "juice", name: "Juice", price: 120, stock: 2, icon: "🍊", color: "#f8e5c5" },
  { id: "chips", name: "Chips", price: 80, stock: 5, icon: "🥔", color: "#f1e3bb" },
  { id: "chocolate", name: "Chocolate", price: 150, stock: 1, icon: "🍫", color: "#e7d5c9" },
  { id: "gum", name: "Gum", price: 30, stock: 0, icon: "🫧", color: "#eadff1" },
];

let items = [];
let balance = 0;
let selectedId = null;
let activity = [];
let pendingItem = null;
let pendingChange = 0;

const productGrid = document.querySelector("#productGrid");
const balanceDisplay = document.querySelector("#balance");
const messageDisplay = document.querySelector("#message");
const stockSummary = document.querySelector("#stockSummary");
const activityLog = document.querySelector("#activityLog");
const trayText = document.querySelector("#trayText");
const trayIcon = document.querySelector("#trayIcon");
const tray = document.querySelector("#tray");
const trayActions = document.querySelector("#trayActions");
const collectButton = document.querySelector("#collectButton");
const keepChangeButton = document.querySelector("#keepChangeButton");

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

function setMessage(text, tone = "") {
  messageDisplay.textContent = text;
  messageDisplay.className = `message ${tone}`.trim();
}

function renderBalance() {
  balanceDisplay.textContent = money(balance);
}

function renderProducts() {
  productGrid.innerHTML = items.map((item) => `
    <button class="product-card ${selectedId === item.id ? "selected" : ""}"
      style="--product-bg:${item.color}"
      data-product="${item.id}"
      aria-label="Select ${item.name}, ${money(item.price)}, ${item.stock === 0 ? "out of stock" : `${item.stock} in stock`}">
      ${item.stock === 0 ? '<span class="sold-out">SOLD OUT</span>' : ""}
      <span class="product-visual" aria-hidden="true">${item.icon}</span>
      <span class="product-top">
        <span class="product-name">${item.name}</span>
        <span class="product-price">${money(item.price)}</span>
      </span>
      <span class="product-stock">${item.stock === 0 ? "Unavailable" : `${item.stock} left in machine`}</span>
    </button>
  `).join("");

  productGrid.querySelectorAll("[data-product]").forEach((button) => {
    button.addEventListener("click", () => selectProduct(button.dataset.product));
  });

  const available = items.reduce((total, item) => total + item.stock, 0);
  stockSummary.textContent = `${available} item${available === 1 ? "" : "s"} available`;
}

function renderActivity() {
  if (!activity.length) {
    activityLog.innerHTML = '<li class="empty-log">No transactions yet</li>';
    return;
  }
  activityLog.innerHTML = activity.map((entry) => `
    <li><strong>${entry.label}</strong><span>${entry.value}</span></li>
  `).join("");
}

function addActivity(label, value) {
  activity.unshift({ label, value });
  activity = activity.slice(0, 5);
  renderActivity();
}

function insertCoin(value, button) {
  if (pendingItem) {
    setMessage(`Collect your ${pendingItem.name} from the tray first.`, "warning");
    return;
  }
  balance += value;
  renderBalance();
  setMessage(`${money(value)} added. Select an item when ready.`, "success");
  addActivity("Coin inserted", `+${money(value)}`);
  button.classList.add("inserted");
  window.setTimeout(() => button.classList.remove("inserted"), 160);
}

function selectProduct(id) {
  if (pendingItem) {
    setMessage(`Collect your ${pendingItem.name} from the tray first.`, "warning");
    return;
  }
  const item = items.find((candidate) => candidate.id === id);
  selectedId = id;
  renderProducts();

  // Assignment-required order: check stock before checking the balance.
  if (item.stock <= 0) {
    setMessage(`Out of stock. Choose another item.`, "warning");
    addActivity(`${item.name} unavailable`, "Out of stock");
    return;
  }

  if (balance < item.price) {
    const shortfall = item.price - balance;
    setMessage(`Not enough. Need ${money(shortfall)} more.`, "warning");
    addActivity(`${item.name} selected`, `Need ${money(shortfall)}`);
    return;
  }

  item.stock -= 1;
  const change = balance - item.price;
  balance = 0;
  selectedId = null;
  renderBalance();
  renderProducts();
  setMessage(`Dispensing ${item.name}. Change: ${money(change)}`, "success");
  addActivity(`${item.name} dispensed`, `Change ${money(change)}`);

  pendingItem = item;
  pendingChange = change;
  tray.classList.add("ready");
  trayActions.hidden = false;
  trayIcon.textContent = item.icon;
  trayIcon.classList.add("delivered");
  if (change > 0) {
    trayText.textContent = `${item.name} and ${money(change)} change are ready`;
    collectButton.textContent = `Collect item + ${money(change)} change`;
    keepChangeButton.textContent = `Keep ${money(change)} as balance`;
    keepChangeButton.hidden = false;
  } else {
    trayText.textContent = `${item.name} is ready to collect`;
    collectButton.textContent = `Collect ${item.name}`;
    keepChangeButton.hidden = true;
  }
  window.setTimeout(() => trayIcon.classList.remove("delivered"), 450);
}

function finishCollection(keepChange) {
  if (!pendingItem) return;
  const collectedName = pendingItem.name;
  const change = pendingChange;
  pendingItem = null;
  pendingChange = 0;
  tray.classList.remove("ready");
  trayActions.hidden = true;
  keepChangeButton.hidden = true;
  trayIcon.textContent = "✓";
  if (keepChange && change > 0) {
    balance = change;
    renderBalance();
    trayText.textContent = `${collectedName} collected — ${money(change)} kept as balance`;
    setMessage(`${collectedName} collected. ${money(change)} is ready for your next purchase.`, "success");
    addActivity(`${collectedName} collected`, `Kept ${money(change)}`);
  } else {
    trayText.textContent = change > 0
      ? `${collectedName} and ${money(change)} change collected`
      : `${collectedName} collected — enjoy!`;
    setMessage(`${collectedName}${change > 0 ? ` and ${money(change)} change` : ""} collected.`, "success");
    addActivity(`${collectedName} collected`, change > 0 ? `Change ${money(change)}` : "Complete");
  }
}

function cancelTransaction() {
  const refund = balance;
  balance = 0;
  selectedId = null;
  renderBalance();
  renderProducts();
  setMessage(`Refund: ${money(refund)}`, refund ? "success" : "");
  addActivity("Transaction cancelled", `Refund ${money(refund)}`);
  trayIcon.textContent = "↩";
  trayText.textContent = refund ? `Please collect your ${money(refund)} refund` : "No balance to refund";
}

function resetDemo() {
  items = INITIAL_ITEMS.map((item) => ({ ...item }));
  balance = 0;
  selectedId = null;
  activity = [];
  pendingItem = null;
  pendingChange = 0;
  renderBalance();
  renderProducts();
  renderActivity();
  setMessage("Insert coins to begin.");
  trayIcon.textContent = "↓";
  trayIcon.classList.remove("delivered");
  tray.classList.remove("ready");
  trayActions.hidden = true;
  keepChangeButton.hidden = true;
  trayText.textContent = "Your item will appear here";
}

document.querySelectorAll("[data-value]").forEach((button) => {
  button.addEventListener("click", () => insertCoin(Number(button.dataset.value), button));
});
document.querySelector("#cancelButton").addEventListener("click", cancelTransaction);
document.querySelector("#resetButton").addEventListener("click", resetDemo);
collectButton.addEventListener("click", () => finishCollection(false));
keepChangeButton.addEventListener("click", () => finishCollection(true));

resetDemo();
