"use strict";

const STORAGE_KEY = "hearth-household-budget-v1";
const DEFAULT_BUDGET = 5200;
const LEGACY_VND_PER_USD = 25000;
const CATEGORY_COLORS = {
  Groceries: "#64d98c",
  Housing: "#bc9bff",
  Transport: "#63b9ff",
  Utilities: "#ffd166",
  Dining: "#ff8b76",
  Healthcare: "#ff83bd",
  Shopping: "#c49bff",
  Entertainment: "#63d6df",
  Salary: "#39d7c3",
  Freelance: "#f5c66f",
  Other: "#a7bdc0"
};
const CATEGORY_MARKS = {
  Groceries: "G", Housing: "H", Transport: "T", Utilities: "U", Dining: "D",
  Healthcare: "+", Shopping: "S", Entertainment: "E", Salary: "↗",
  Freelance: "F", Other: "·"
};
const EXPENSE_CATEGORIES = ["Groceries", "Housing", "Transport", "Utilities", "Dining", "Healthcare", "Shopping", "Entertainment", "Other"];
const INCOME_CATEGORIES = ["Salary", "Freelance", "Other"];
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const elements = {
  warning: document.querySelector("#storage-warning"),
  month: document.querySelector("#month-filter"),
  income: document.querySelector("#total-income"),
  expenses: document.querySelector("#total-expenses"),
  balance: document.querySelector("#net-balance"),
  balanceStatus: document.querySelector("#balance-status"),
  savingsRate: document.querySelector("#savings-rate"),
  savingsChip: document.querySelector("#savings-chip"),
  donut: document.querySelector("#donut-chart"),
  donutTotal: document.querySelector("#donut-total"),
  legend: document.querySelector("#category-legend"),
  chartPeriod: document.querySelector("#chart-period"),
  budgetUsed: document.querySelector("#budget-used"),
  budgetTotal: document.querySelector("#budget-total"),
  budgetProgress: document.querySelector("#budget-progress"),
  budgetTrack: document.querySelector("#budget-progress-track"),
  budgetCaption: document.querySelector("#budget-caption"),
  budgetPercent: document.querySelector("#budget-percent"),
  budgetTip: document.querySelector("#budget-tip"),
  transactionCount: document.querySelector("#transaction-count"),
  transactionList: document.querySelector("#transaction-list"),
  emptyState: document.querySelector("#empty-state"),
  search: document.querySelector("#search-filter"),
  typeFilter: document.querySelector("#type-filter"),
  categoryFilter: document.querySelector("#category-filter"),
  transactionDialog: document.querySelector("#transaction-dialog"),
  transactionForm: document.querySelector("#transaction-form"),
  transactionTitle: document.querySelector("#transaction-dialog-title"),
  transactionId: document.querySelector("#transaction-id"),
  transactionType: document.querySelector("#transaction-type"),
  transactionAmount: document.querySelector("#transaction-amount"),
  transactionDate: document.querySelector("#transaction-date"),
  transactionCategory: document.querySelector("#transaction-category"),
  transactionMethod: document.querySelector("#transaction-method"),
  transactionNote: document.querySelector("#transaction-note"),
  budgetDialog: document.querySelector("#budget-dialog"),
  budgetForm: document.querySelector("#budget-form"),
  budgetInput: document.querySelector("#monthly-budget-input"),
  importFile: document.querySelector("#import-file"),
  toast: document.querySelector("#toast")
};

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function monthString(date = new Date()) {
  return localDateString(date).slice(0, 7);
}

function sampleDate(daysAgo) {
  const date = new Date();
  date.setDate(Math.max(1, date.getDate() - daysAgo));
  return localDateString(date);
}

function makeId() {
  return globalThis.crypto && typeof globalThis.crypto.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function sampleTransactions() {
  return [
    { id: makeId(), type: "income", amount: 6800, category: "Salary", date: sampleDate(2), method: "Direct deposit", note: "Monthly take-home pay" },
    { id: makeId(), type: "expense", amount: 2100, category: "Housing", date: sampleDate(3), method: "Bank transfer", note: "Monthly rent" },
    { id: makeId(), type: "expense", amount: 685.42, category: "Groceries", date: sampleDate(1), method: "Debit card", note: "Weekly grocery shop" },
    { id: makeId(), type: "expense", amount: 245.18, category: "Utilities", date: sampleDate(5), method: "Bank transfer", note: "Electricity and water" },
    { id: makeId(), type: "expense", amount: 290, category: "Transport", date: sampleDate(4), method: "Credit card", note: "Fuel and transit pass" },
    { id: makeId(), type: "income", amount: 550, category: "Freelance", date: sampleDate(7), method: "Bank transfer", note: "Weekend design project" },
    { id: makeId(), type: "expense", amount: 175.5, category: "Dining", date: sampleDate(2), method: "Debit card", note: "Dinner with family" },
    { id: makeId(), type: "expense", amount: 85, category: "Entertainment", date: sampleDate(6), method: "Credit card", note: "Family movie night" }
  ];
}

function validTransaction(item) {
  const parsedDate = item && typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    ? new Date(`${item.date}T00:00:00Z`)
    : null;
  return item && typeof item === "object" &&
    (item.type === "income" || item.type === "expense") &&
    typeof item.amount === "number" && Number.isFinite(item.amount) && item.amount > 0 &&
    typeof item.category === "string" && item.category.trim().length > 0 &&
    parsedDate instanceof Date && Number.isFinite(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === item.date &&
    (item.currency === undefined || item.currency === "VND" || item.currency === "USD") &&
    (item.note === undefined || typeof item.note === "string") &&
    (item.method === undefined || typeof item.method === "string");
}

function legacyUsdAmount(amount, currency, exchangeRate) {
  const usdAmount = currency === "VND" ? amount / exchangeRate : amount;
  return Math.round((usdAmount + Number.EPSILON) * 100) / 100;
}

function normalizeTransaction(item, exchangeRate = LEGACY_VND_PER_USD) {
  return {
    id: item.id || makeId(),
    type: item.type,
    amount: legacyUsdAmount(item.amount, item.currency, exchangeRate),
    category: item.category.trim(),
    date: item.date,
    method: (item.method || "").trim(),
    note: (item.note || "").trim()
  };
}

function readSavedState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return {
      transactions: sampleTransactions(),
      monthlyBudget: DEFAULT_BUDGET,
      storageAvailable: true,
      hasSaved: false,
      needsMigration: false
    };
    const parsed = JSON.parse(saved);
    const exchangeRate = parsed && parsed.exchangeRate !== undefined ? parsed.exchangeRate : LEGACY_VND_PER_USD;
    if (!parsed || !Array.isArray(parsed.transactions) || !parsed.transactions.every(validTransaction) ||
        typeof parsed.monthlyBudget !== "number" || !Number.isFinite(parsed.monthlyBudget) || parsed.monthlyBudget <= 0 ||
        (parsed.monthlyBudgetCurrency !== undefined && !["VND", "USD"].includes(parsed.monthlyBudgetCurrency)) ||
        typeof exchangeRate !== "number" || !Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      return { transactions: sampleTransactions(), monthlyBudget: DEFAULT_BUDGET, storageAvailable: false, hasSaved: true, needsMigration: false };
    }
    const needsMigration = parsed.version !== 3 || parsed.transactions.some(item => item.currency !== undefined) ||
      parsed.monthlyBudgetCurrency !== undefined || parsed.displayCurrency !== undefined || parsed.exchangeRate !== undefined;
    return {
      transactions: parsed.transactions.map(item => normalizeTransaction(item, exchangeRate)),
      monthlyBudget: legacyUsdAmount(parsed.monthlyBudget, parsed.monthlyBudgetCurrency, exchangeRate),
      storageAvailable: true,
      hasSaved: true,
      needsMigration
    };
  } catch {
    return { transactions: sampleTransactions(), monthlyBudget: DEFAULT_BUDGET, storageAvailable: false, hasSaved: true, needsMigration: false };
  }
}

const initialState = readSavedState();
const state = {
  transactions: initialState.transactions,
  monthlyBudget: initialState.monthlyBudget,
  storageAvailable: initialState.storageAvailable,
  selectedMonth: monthString()
};

function showStorageWarning(message) {
  elements.warning.textContent = message;
  elements.warning.hidden = false;
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 3,
      monthlyBudget: state.monthlyBudget,
      transactions: state.transactions
    }));
    state.storageAvailable = true;
  } catch {
    state.storageAvailable = false;
    showStorageWarning("This browser isn’t allowing local storage right now. Your changes will stay available until you close this tab; use Export JSON to keep a backup.");
    return;
  }
  if (!elements.warning.hidden) elements.warning.hidden = true;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatCurrency(value, compact = false) {
  const options = {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 1 : 2
  };
  if (compact) {
    options.notation = "compact";
  }
  return new Intl.NumberFormat("en-US", options).format(value).replace(/([KMB])$/, suffix => suffix.toLowerCase());
}

function getMonthTransactions() {
  return state.transactions.filter(transaction => transaction.date.slice(0, 7) === state.selectedMonth);
}

function totalAmount(transactions) {
  return transactions.reduce((total, item) => total + item.amount, 0);
}

function monthLabel(value) {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
}

function renderSummary(monthTransactions) {
  const income = totalAmount(monthTransactions.filter(item => item.type === "income"));
  const expenses = totalAmount(monthTransactions.filter(item => item.type === "expense"));
  const balance = income - expenses;
  const savings = income > 0 ? (balance / income) * 100 : 0;
  elements.income.title = formatCurrency(income);
  elements.expenses.title = formatCurrency(expenses);
  elements.balance.title = formatCurrency(balance);
  elements.income.textContent = formatCurrency(income);
  elements.expenses.textContent = formatCurrency(expenses);
  elements.balance.textContent = formatCurrency(balance);
  elements.balance.classList.toggle("negative", balance < 0);
  elements.balanceStatus.textContent = balance < 0 ? "Over income" : "On track";
  elements.balanceStatus.classList.toggle("negative-status", balance < 0);
  elements.savingsRate.textContent = `${Math.round(savings)}%`;
  elements.savingsRate.classList.toggle("negative", savings < 0);
  elements.savingsChip.textContent = income ? "of income" : "no income yet";
}

function renderBreakdown(monthTransactions) {
  const expenses = monthTransactions.filter(item => item.type === "expense");
  const totals = new Map();
  for (const transaction of expenses) {
    totals.set(transaction.category, (totals.get(transaction.category) || 0) + transaction.amount);
  }
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const total = totalAmount(expenses);
  const gradient = sorted.length
    ? sorted.reduce((result, [category, amount], index) => {
      const start = index === 0 ? 0 : sorted.slice(0, index).reduce((sum, entry) => sum + entry[1], 0) / total * 100;
      const end = sorted.slice(0, index + 1).reduce((sum, entry) => sum + entry[1], 0) / total * 100;
      return `${result}${index ? ", " : ""}${CATEGORY_COLORS[category] || CATEGORY_COLORS.Other} ${start}% ${end}%`;
    }, "conic-gradient(") + ")"
    : "conic-gradient(#293a40 0deg 360deg)";
  elements.donut.style.background = gradient;
  elements.donut.setAttribute("aria-label", sorted.length
    ? `Expenses by category for ${monthLabel(state.selectedMonth)}. Total ${formatCurrency(total)}.`
    : `No expenses for ${monthLabel(state.selectedMonth)}.`);
  elements.donutTotal.textContent = formatCurrency(total, true);
  elements.legend.innerHTML = sorted.length
    ? sorted.slice(0, 5).map(([category, amount]) => `
        <div class="legend-item">
          <span class="legend-dot" style="background:${CATEGORY_COLORS[category] || CATEGORY_COLORS.Other}"></span>
          <span class="legend-name">${escapeHtml(category)}</span>
          <span class="legend-value">${formatCurrency(amount, true)}</span>
        </div>`).join("")
    : '<p class="legend-empty">Add an expense to see your spending categories here.</p>';
  elements.chartPeriod.textContent = monthLabel(state.selectedMonth);
}

function renderBudget(monthTransactions) {
  const expenses = totalAmount(monthTransactions.filter(item => item.type === "expense"));
  const budget = state.monthlyBudget;
  const percentage = budget > 0 ? expenses / budget * 100 : 0;
  const visualPercentage = Math.min(percentage, 100);
  elements.budgetUsed.textContent = formatCurrency(expenses, true);
  elements.budgetTotal.textContent = formatCurrency(budget, true);
  elements.budgetProgress.style.width = `${visualPercentage}%`;
  elements.budgetProgress.classList.toggle("over-budget", percentage > 100);
  elements.budgetTrack.setAttribute("aria-valuenow", String(Math.round(visualPercentage)));
  elements.budgetTrack.setAttribute("aria-valuetext", `${Math.round(percentage)}% of monthly budget used`);
  elements.budgetPercent.textContent = `${Math.round(percentage)}%`;
  if (percentage > 100) {
    elements.budgetCaption.textContent = `${formatCurrency(expenses - budget)} over your plan`;
    elements.budgetTip.textContent = "You’re past this month’s plan. A quick look at the categories can help you decide what comes next.";
  } else if (percentage >= 80) {
    elements.budgetCaption.textContent = `${formatCurrency(budget - expenses)} left in your plan`;
    elements.budgetTip.textContent = "You’re getting close to your plan. Take a moment to check what’s coming up this month.";
  } else {
    elements.budgetCaption.textContent = `${formatCurrency(budget - expenses)} left in your plan`;
    elements.budgetTip.textContent = "A plan isn’t a limit — it’s a little more clarity for the month ahead.";
  }
}

function renderCategoryOptions() {
  const previous = elements.categoryFilter.value || "all";
  const categories = [...new Set(state.transactions.map(item => item.category))].sort((a, b) => a.localeCompare(b));
  elements.categoryFilter.innerHTML = '<option value="all">All categories</option>' +
    categories.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  elements.categoryFilter.value = categories.includes(previous) ? previous : "all";
}

function transactionMatchesSearch(item, query) {
  if (!query) return true;
  return [item.category, item.note, item.method, item.type]
    .some(value => String(value || "").toLowerCase().includes(query));
}

function renderTransactions() {
  const query = elements.search.value.trim().toLowerCase();
  const type = elements.typeFilter.value;
  const category = elements.categoryFilter.value;
  const visible = state.transactions
    .filter(item => item.date.slice(0, 7) === state.selectedMonth)
    .filter(item => type === "all" || item.type === type)
    .filter(item => category === "all" || item.category === category)
    .filter(item => transactionMatchesSearch(item, query))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  elements.transactionCount.textContent = String(visible.length);
  elements.transactionList.innerHTML = visible.map(item => {
    const note = item.note || item.category;
    const details = [item.category, item.note && item.note !== item.category ? item.note : ""].filter(Boolean).join(" · ");
    const sign = item.type === "income" ? "+" : "−";
    return `
      <article class="transaction-row">
        <div class="transaction-main">
          <span class="category-icon" data-category="${escapeHtml(item.category)}" aria-hidden="true">${escapeHtml(CATEGORY_MARKS[item.category] || item.category.slice(0, 1).toUpperCase())}</span>
          <div class="transaction-text">
            <div class="transaction-title">${escapeHtml(note)}</div>
            <div class="transaction-subtitle">${escapeHtml(details)}</div>
          </div>
        </div>
        <span class="transaction-date">${escapeHtml(shortDate.format(new Date(`${item.date}T12:00:00`)))}</span>
        <span class="transaction-method">${escapeHtml(item.method || "—")}</span>
        <span class="transaction-amount ${item.type}">${sign}${formatCurrency(item.amount)}</span>
        <div class="row-actions">
          <button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(item.id)}" aria-label="Edit ${escapeHtml(note)}">✎</button>
          <button class="row-action delete" type="button" data-action="delete" data-id="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(note)}">×</button>
        </div>
      </article>`;
  }).join("");
  const hasTransactions = visible.length > 0;
  elements.transactionList.hidden = !hasTransactions;
  elements.emptyState.hidden = hasTransactions;
}

function render() {
  const monthTransactions = getMonthTransactions();
  renderSummary(monthTransactions);
  renderBreakdown(monthTransactions);
  renderBudget(monthTransactions);
  renderCategoryOptions();
  renderTransactions();
}

let toastTimer;
function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", isError);
  elements.toast.classList.add("visible");
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("visible"), 3000);
}

function updateCategoryOptions(selectedCategory = "") {
  const type = elements.transactionType.value;
  const defaults = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const existing = state.transactions.filter(item => item.type === type).map(item => item.category);
  const categories = [...new Set([...defaults, ...existing])];
  elements.transactionCategory.innerHTML = categories.map(category =>
    `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  if (categories.includes(selectedCategory)) elements.transactionCategory.value = selectedCategory;
}

function openTransactionDialog(transaction = null) {
  elements.transactionForm.reset();
  elements.transactionId.value = transaction ? transaction.id : "";
  elements.transactionType.value = transaction ? transaction.type : "expense";
  document.querySelectorAll(".type-option").forEach(button => {
    const selected = button.dataset.type === elements.transactionType.value;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  updateCategoryOptions(transaction ? transaction.category : "");
  elements.transactionAmount.value = transaction ? String(transaction.amount) : "";
  elements.transactionDate.value = transaction ? transaction.date : localDateString();
  elements.transactionMethod.value = transaction ? transaction.method || "" : "";
  elements.transactionNote.value = transaction ? transaction.note || "" : "";
  elements.transactionTitle.textContent = transaction ? "Edit transaction" : "Add a transaction";
  document.querySelector("#save-transaction").textContent = transaction ? "Save changes" : "Save transaction";
  elements.transactionDialog.showModal();
  elements.transactionAmount.focus();
}

function downloadFile(filename, contents, type) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportJson() {
  const backup = {
    version: 3,
    exportedAt: new Date().toISOString(),
    monthlyBudget: state.monthlyBudget,
    transactions: state.transactions
  };
  downloadFile("hearth-budget-backup.json", JSON.stringify(backup, null, 2), "application/json");
  showToast("Your JSON backup is ready.");
}

function exportCsv() {
  const rows = [
    ["Date", "Type", "Category", "Amount (USD)", "Account or method", "Note"],
    ...state.transactions.map(item => [item.date, item.type, item.category, item.amount, item.method || "", item.note || ""])
  ];
  downloadFile("hearth-transactions.csv", rows.map(row => row.map(csvCell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  showToast("Your transaction CSV is ready.");
}

function importJsonFile(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const items = Array.isArray(parsed) ? parsed : parsed && parsed.transactions;
      if (!Array.isArray(items) || !items.every(validTransaction)) {
        throw new Error("The backup must contain valid transactions with a date, category, type, and positive amount.");
      }
      const monthlyBudget = Array.isArray(parsed) ? state.monthlyBudget : parsed.monthlyBudget;
      if (monthlyBudget !== undefined && (typeof monthlyBudget !== "number" || !Number.isFinite(monthlyBudget) || monthlyBudget <= 0)) {
        throw new Error("The backup has an invalid monthly budget.");
      }
      const monthlyBudgetCurrency = Array.isArray(parsed) ? "USD" : parsed.monthlyBudgetCurrency || "USD";
      const exchangeRate = Array.isArray(parsed) || parsed.exchangeRate === undefined ? LEGACY_VND_PER_USD : parsed.exchangeRate;
      if (!["VND", "USD"].includes(monthlyBudgetCurrency) ||
          typeof exchangeRate !== "number" || !Number.isFinite(exchangeRate) || exchangeRate <= 0) {
        throw new Error("The backup has invalid budget or exchange-rate settings.");
      }
      state.transactions = items.map(item => normalizeTransaction(item, exchangeRate));
      if (monthlyBudget !== undefined) state.monthlyBudget = legacyUsdAmount(monthlyBudget, monthlyBudgetCurrency, exchangeRate);
      persistState();
      render();
      showToast(`Imported ${items.length} transaction${items.length === 1 ? "" : "s"}.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not read this backup file.", true);
    } finally {
      elements.importFile.value = "";
    }
  });
  reader.addEventListener("error", () => {
    elements.importFile.value = "";
    showToast("The selected backup could not be read.", true);
  });
  reader.readAsText(file);
}

elements.month.value = state.selectedMonth;
if (!initialState.storageAvailable) {
  showStorageWarning("Saved data could not be read in this browser. You can still use Hearth in this tab, or import a JSON backup.");
} else if (!initialState.hasSaved || initialState.needsMigration) {
  persistState();
}
render();

document.querySelector("#add-transaction").addEventListener("click", () => openTransactionDialog());
document.querySelector("#empty-add-transaction").addEventListener("click", () => openTransactionDialog());
document.querySelector("#edit-budget").addEventListener("click", () => {
  elements.budgetInput.value = String(state.monthlyBudget);
  elements.budgetDialog.showModal();
  elements.budgetInput.focus();
});
document.querySelectorAll("[data-close-dialog]").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
document.querySelectorAll(".type-option").forEach(button => {
  button.addEventListener("click", () => {
    elements.transactionType.value = button.dataset.type;
    document.querySelectorAll(".type-option").forEach(option => {
      const selected = option === button;
      option.classList.toggle("selected", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
    updateCategoryOptions();
  });
});
elements.transactionForm.addEventListener("submit", event => {
  event.preventDefault();
  const amount = Number(elements.transactionAmount.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter an amount greater than zero.", true);
    return;
  }
  const transaction = {
    id: elements.transactionId.value || makeId(),
    type: elements.transactionType.value,
    amount,
    category: elements.transactionCategory.value,
    date: elements.transactionDate.value,
    method: elements.transactionMethod.value,
    note: elements.transactionNote.value.trim()
  };
  if (!validTransaction(transaction)) {
    showToast("Check the transaction details and try again.", true);
    return;
  }
  const existingIndex = state.transactions.findIndex(item => item.id === transaction.id);
  if (existingIndex >= 0) state.transactions[existingIndex] = transaction;
  else state.transactions.push(transaction);
  state.selectedMonth = transaction.date.slice(0, 7);
  elements.month.value = state.selectedMonth;
  persistState();
  render();
  elements.transactionDialog.close();
  showToast(existingIndex >= 0 ? "Transaction updated." : "Transaction added.");
});
elements.budgetForm.addEventListener("submit", event => {
  event.preventDefault();
  const amount = Number(elements.budgetInput.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter a budget greater than zero.", true);
    return;
  }
  state.monthlyBudget = amount;
  persistState();
  render();
  elements.budgetDialog.close();
  showToast("Monthly plan updated.");
});
elements.month.addEventListener("change", () => {
  if (!elements.month.value) return;
  state.selectedMonth = elements.month.value;
  render();
});
elements.search.addEventListener("input", renderTransactions);
elements.typeFilter.addEventListener("change", renderTransactions);
elements.categoryFilter.addEventListener("change", renderTransactions);
elements.transactionList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const transaction = state.transactions.find(item => item.id === button.dataset.id);
  if (!transaction) return;
  if (button.dataset.action === "edit") openTransactionDialog(transaction);
  if (button.dataset.action === "delete" && window.confirm(`Delete “${transaction.note || transaction.category}”?`)) {
    state.transactions = state.transactions.filter(item => item.id !== transaction.id);
    persistState();
    render();
    showToast("Transaction deleted.");
  }
});
document.querySelector("#view-all-transactions").addEventListener("click", () => {
  elements.typeFilter.value = "all";
  elements.categoryFilter.value = "all";
  elements.search.value = "";
  renderTransactions();
  document.querySelector("#transactions").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelector("#export-json").addEventListener("click", exportJson);
document.querySelector("#export-csv").addEventListener("click", exportCsv);
document.querySelector("#import-json").addEventListener("click", () => elements.importFile.click());
elements.importFile.addEventListener("change", () => {
  if (elements.importFile.files && elements.importFile.files[0]) importJsonFile(elements.importFile.files[0]);
});
document.querySelector("#load-sample").addEventListener("click", () => {
  state.transactions = sampleTransactions();
  state.monthlyBudget = DEFAULT_BUDGET;
  state.selectedMonth = monthString();
  elements.month.value = state.selectedMonth;
  elements.typeFilter.value = "all";
  elements.categoryFilter.value = "all";
  elements.search.value = "";
  persistState();
  render();
  showToast("Sample household data loaded.");
});
document.querySelector("#clear-data").addEventListener("click", () => {
  if (!window.confirm("Clear all transactions and reset the monthly plan on this device? This can’t be undone.")) return;
  state.transactions = [];
  state.monthlyBudget = DEFAULT_BUDGET;
  elements.search.value = "";
  elements.typeFilter.value = "all";
  elements.categoryFilter.value = "all";
  persistState();
  render();
  showToast("Your household data has been cleared.");
});
