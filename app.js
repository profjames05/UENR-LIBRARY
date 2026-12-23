const page = document.body.dataset.page;
const find = (id) => document.getElementById(id);
const isStaffPage = page === 'librarian-dashboard';

function applyTheme(theme) {
  const root = document.documentElement;
  root.setAttribute('data-bs-theme', theme);
  const toggle = find('themeToggle');
  const dark = theme === 'dark';
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.querySelector('[aria-hidden="true"]').textContent = dark ? '☀' : '☾';
    toggle.querySelector('.theme-label').textContent = dark ? 'Light' : 'Dark';
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#071c15' : '#073b2a');
}

const storedTheme = (() => {
  try { return localStorage.getItem('uenr-theme'); } catch { return null; }
})();
applyTheme(storedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

find('themeToggle')?.addEventListener('click', () => {
  const theme = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try { localStorage.setItem('uenr-theme', theme); } catch {}
});

function show(text, tone = 'normal', targetId = 'message') {
  const message = find(targetId);
  if (!message) return;
  message.textContent = text;
  message.classList.toggle('error', tone === 'error');
}

let fileModeRedirectPending = false;

function redirectFromFileMode() {
  if (window.location.protocol !== 'file:') return;
  fileModeRedirectPending = true;
  const fileName = window.location.pathname.split(/[\\/]/).pop() || 'index.html';
  const serverUrl = `http://127.0.0.1:8000/frontend/${fileName}${window.location.search}`;

  fetch(serverUrl, { mode: 'no-cors', cache: 'no-store' })
    .then(() => window.location.replace(serverUrl))
    .catch(() => {
      fileModeRedirectPending = false;
      show('A local PHP server is required. Double-click start-server.bat, then open http://127.0.0.1:8000/frontend/index.html.', 'error');
    });
}

redirectFromFileMode();

function showAdmin(text, tone = 'normal') {
  const message = find('adminMessage');
  if (!message) return;
  message.textContent = text;
  message.classList.toggle('error', tone === 'error');
}

async function api(url, data, targetId = 'message') {
  if (window.location.protocol === 'file:') {
    if (!fileModeRedirectPending) {
      show('A local PHP server is required. Double-click start-server.bat, then open http://127.0.0.1:8000/frontend/index.html.', 'error', targetId);
    }
    return null;
  }

  const options = data ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  } : {};

  try {
    const response = await fetch('../backend/' + url, options);
    const result = await response.json();
    if (!response.ok) {
      show(result.error || 'The request could not be completed.', 'error', targetId);
      return null;
    }
    return result;
  } catch {
    show('Cannot reach the library service. Open the site through localhost and confirm MySQL is running.', 'error', targetId);
    return null;
  }
}

function setTableLoading(table, text) {
  table.replaceChildren();
  const row = table.insertRow();
  row.className = 'empty-row';
  const cell = row.insertCell();
  cell.colSpan = 5;
  cell.textContent = text;
}

function drawTable(table, headings, rows, buttonFor, emptyText = 'No records found.') {
  table.replaceChildren();
  const head = table.createTHead().insertRow();
  headings.forEach((text) => {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = text;
    head.appendChild(cell);
  });

  const body = table.createTBody();
  if (!rows.length) {
    const row = body.insertRow();
    row.className = 'empty-row';
    const cell = row.insertCell();
    cell.colSpan = headings.length;
    cell.textContent = emptyText;
    return;
  }

  rows.forEach((rowData) => {
    const line = body.insertRow();
    rowData.cells.forEach((value, index) => {
      const cell = line.insertCell();
      cell.dataset.label = headings[index];
      if (index === 2 && rowData.status) {
        const pill = document.createElement('span');
        pill.className = `status-pill ${rowData.status}`;
        pill.textContent = value ?? '-';
        cell.appendChild(pill);
      } else {
        cell.textContent = value ?? '-';
      }
    });

    const action = buttonFor && buttonFor(rowData);
    const cell = line.insertCell();
    cell.dataset.label = headings[headings.length - 1];
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `table-action ${action.danger ? 'danger' : ''}`;
      button.textContent = action.label;
      button.addEventListener('click', async () => {
        if (!confirm(`${action.label}?`)) return;
        button.disabled = true;
        button.textContent = 'Please wait…';
        if (await api(action.url, { id: rowData.id })) {
          show(action.success || 'Changes saved.');
          refresh();
        } else {
          button.disabled = false;
          button.textContent = action.label;
        }
      });
      cell.appendChild(button);
    }
  });
}

async function loadBooks() {
  const table = find('books');
  if (!table) return;
  const search = find('search');
  setTableLoading(table, 'Loading catalogue…');
  const books = await api('books.php?search=' + encodeURIComponent(search?.value || ''));
  if (!books) {
    setTableLoading(table, 'Catalogue unavailable.');
    return;
  }

  const rows = books.map((book) => ({
    id: book.id,
    cells: [book.book_code, book.title, book.author, book.available]
  }));

  drawTable(table, ['Code', 'Title', 'Author', 'Available', ''], rows, () => {
    if (page === 'student-dashboard') {
      return { label: 'Request', url: 'loans.php?action=request', success: 'Borrowing request submitted.' };
    }
    if (isStaffPage) {
      return { label: 'Delete', url: 'books.php?action=delete', danger: true, success: 'Book deleted.' };
    }
  }, 'No books match this search.');

  const count = find('resultCount');
  if (count) count.textContent = `${books.length} ${books.length === 1 ? 'book' : 'books'}`;
  const catalogCount = find('catalogCount');
  if (catalogCount) catalogCount.textContent = books.length;
}

async function loadLoans() {
  const table = find('loans');
  if (!table) return;
  setTableLoading(table, 'Loading borrowing records…');
  const loans = await api('loans.php');
  if (!loans) {
    setTableLoading(table, 'Borrowing records unavailable.');
    return;
  }

  const rows = loans.map((loan) => ({
    id: loan.id,
    status: loan.status,
    cells: [loan.full_name, loan.title, loan.status, loan.due_date || '—']
  }));

  drawTable(table, ['Student', 'Book', 'Status', 'Due date', ''], rows, (row) => {
    if (!isStaffPage) return null;
    if (row.status === 'pending') {
      return { label: 'Approve', url: 'loans.php?action=approve', success: 'Request approved.' };
    }
    if (row.status === 'borrowed') {
      return { label: 'Return', url: 'loans.php?action=return', success: 'Book marked as returned.' };
    }
  }, 'No borrowing records yet.');
}

function refresh() {
  if (find('books')) loadBooks();
  if (find('loans')) loadLoans();
}

function onSubmit(id, handler) {
  find(id)?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const original = button?.innerHTML;
    if (button) {
      button.disabled = true;
      button.textContent = 'Please wait…';
    }
    await handler(Object.fromEntries(new FormData(form)), form);
    if (button) {
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

onSubmit('loginForm', async (data) => {
  const result = await api('auth.php?action=login', data);
  if (result) {
    show('Login successful. Opening your dashboard…');
    window.location.assign(result.role === 'student' ? 'student-dashboard.html' : 'librarian-dashboard.html');
  }
});

onSubmit('adminLoginForm', async (data) => {
  const result = await api('auth.php?action=login', data, 'adminMessage');
  if (result) {
    showAdmin('Login successful. Opening the admin workspace…');
    window.location.assign('librarian-dashboard.html');
  }
});

onSubmit('adminForm', async (data) => {
  if (await api('auth.php?action=create_admin', data)) {
    show('Administrator account created. Share the password privately.');
    find('adminForm')?.reset();
  }
});

onSubmit('registerForm', async (data) => {
  if (data.password !== data.confirm) {
    show('Passwords do not match.', 'error');
    return;
  }
  if (await api('auth.php?action=register', data)) {
    show('Account created. Redirecting to login…');
    window.setTimeout(() => window.location.assign('login.html'), 700);
  }
});

onSubmit('bookForm', async (data, form) => {
  if (await api('books.php', data)) {
    form.reset();
    show('Book added to the catalogue.');
    loadBooks();
  }
});

let searchTimer;
find('search')?.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadBooks, 250);
});

find('logout')?.addEventListener('click', async () => {
  if (await api('auth.php?action=logout', {})) {
    window.location.assign('login.html');
  }
});

const adminTrigger = find('adminTrigger');
const adminDialog = find('adminDialog');
adminTrigger?.addEventListener('click', (event) => event.preventDefault());
adminTrigger?.addEventListener('dblclick', (event) => {
  event.preventDefault();
  if (adminDialog && window.bootstrap?.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(adminDialog).show();
  } else if (adminDialog) {
    adminDialog.classList.add('show');
    adminDialog.style.display = 'block';
  }
});

find('closeAdminDialog')?.addEventListener('click', () => {
  if (!window.bootstrap?.Modal && adminDialog) {
    adminDialog.classList.remove('show');
    adminDialog.style.display = 'none';
  }
});

const accountSwitch = document.querySelector('.account-switch');
if (accountSwitch) {
  const loginDescription = find('login-description');
  const setAccountType = (type) => {
    accountSwitch.querySelectorAll('[data-account-type]').forEach((button) => {
      button.classList.toggle('active', button.dataset.accountType === type);
    });
    const input = find('loginForm')?.querySelector('input[name="account_type"]');
    if (input) input.value = type;
    if (loginDescription) {
      loginDescription.textContent = type === 'student'
        ? 'Enter your student account details to continue.'
        : 'Enter your library staff account details to continue.';
    }

  };

  accountSwitch.addEventListener('click', (event) => {
    const button = event.target.closest('[data-account-type]');
    if (button) setAccountType(button.dataset.accountType);
  });

  const requestedRole = new URLSearchParams(window.location.search).get('role');
  setAccountType(requestedRole === 'staff' ? 'librarian' : 'student');
}

async function loadSession() {
  if (page !== 'librarian-dashboard') return;
  const session = await api('auth.php?action=session', {});
  if (session?.role === 'admin') {
    const panel = find('adminPanel');
    if (panel) panel.hidden = false;
  }
}

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && find('search')) {
    event.preventDefault();
    find('search').focus();
  }
});

refresh();
loadSession();
