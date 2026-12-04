// StockFlow UI controller: connects user actions, business logic, and page rendering.
import { loadState, saveState } from './storage.js';
import { createSeedState } from './seed.js';
import {
  money,
  dateTime,
  dateShort,
  escapeHTML,
  orderTotal,
  orderUnits,
  stockStatus,
  statusBadge,
  addActivity,
  dashboardStats,
  createOrder,
  cancelOrder,
  updateOrderStatus,
  adjustStock,
  saveProduct
} from './domain.js';

let state = loadState() || createSeedState();
let currentPage = 'dashboard';
let modalSubmit = null;

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ================= CORE UTILITIES & UI HELPERS ================= */

// Save the latest application state in the browser's LocalStorage.
function persist() {
  if (!saveState(state)) {
    toast('Could not save data. Browser storage may be full.', 'error');
  }
}

// Show a short success or error message to the user.
function toast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('#toast-region').append(el);
  setTimeout(() => el.remove(), 3200);
}

// Return a table row message when a list has no matching records.
function emptyRow(cols, message = 'No records found yet.') {
  return `
    <tr>
      <td colspan="${cols}">
        <div class="empty-state">${escapeHTML(message)}</div>
      </td>
    </tr>
  `;
}

// Choose a small visual symbol based on the product category.
function iconFor(category) {
  const icons = {
    'Electronics': '⌁',
    'Home & Living': '⌂',
    'Kitchen': '◒',
    'Accessories': '◇'
  };
  return icons[category] || '▣';
}

// Build the product name and category cell used in tables.
function productCell(p) {
  return `
    <div class="product-cell">
      <div class="product-thumb">${iconFor(p.category)}</div>
      <div>
        <strong>${escapeHTML(p.name)}</strong>
        <small>${escapeHTML(p.category)}</small>
      </div>
    </div>
  `;
}

// Display the current stock condition as a colored status label.
function stockBadge(p) {
  const s = stockStatus(p);
  const label = s === 'out' ? 'Out of stock' : s === 'low' ? 'Low stock' : 'In stock';
  return `<span class="status status-${s}">${label}</span>`;
}

/* ================= PAGE RENDERING ================= */

// Refresh every page section after the application data changes.
function render() {
  renderDashboard();
  renderProducts();
  renderInventory();
  renderOrders();
  renderActivities();
  $('#nav-low-count').textContent = state.products.filter(p => stockStatus(p) !== 'healthy').length;
}

// Calculate and display dashboard statistics, charts, and summaries.
function renderDashboard() {
  const s = dashboardStats(state);

  const stats = [
    ['Total products', s.products, '▣', 'stat-products', 'Across all categories'],
    ['Active orders', s.orders, '▧', 'stat-orders', `${s.completed} completed orders`],
    ['Total revenue', money(s.revenue), '৳', 'stat-revenue', 'Completed orders only'],
    ['Low stock alerts', s.low + s.out, '!', 'stat-low', `${s.out} out of stock`]
  ];

  $('#dashboard-stats').innerHTML = stats.map(([label, value, ico, cls, note]) => `
    <div class="stat-card ${cls}">
      <div class="stat-top">
        <span>${label}</span>
        <i class="stat-icon">${ico}</i>
      </div>
      <div class="stat-value">${value}</div>
      <div class="stat-note">${note}</div>
    </div>
  `).join('');

  $('#revenue-total').textContent = money(s.revenue);

  // 7-Month Revenue Line Chart
  const monthly = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (6 - i));
    const value = state.orders
      .filter(o => {
        const od = new Date(o.createdAt);
        return o.status === 'Completed' && od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      })
      .reduce((a, o) => a + orderTotal(o), 0);

    return {
      label: d.toLocaleString('en', { month: 'short' }),
      value
    };
  });

  const max = Math.max(...monthly.map(x => x.value), 1);
  const pts = monthly.map((x, i) => `${i * 116.5 + 4},${170 - (x.value / max) * 145}`).join(' ');
  const path = `M ${pts.split(' ').join(' L ')}`;

  $('#chart-line').setAttribute('d', path);
  $('#chart-fill').setAttribute('d', `${path} L 704,180 L 4,180 Z`);
  $('#chart-labels').innerHTML = monthly.map(x => `<span>${x.label}</span>`).join('');

  // Stock Health Donut Ring
  const healthy = state.products.filter(p => stockStatus(p) === 'healthy').length;
  const low = s.low;
  const out = s.out;
  const total = Math.max(state.products.length, 1);
  const pct = Math.round((healthy / total) * 100);

  const healthyEnd = (healthy / total) * 100;
  const lowEnd = ((healthy + low) / total) * 100;

  $('#stock-ring').style.background = `conic-gradient(#20a779 0 ${healthyEnd}%, #e9a444 ${healthyEnd}% ${lowEnd}%, #e46b70 ${lowEnd}% 100%)`;
  $('#stock-health-percent').textContent = `${pct}%`;
  $('#healthy-count').textContent = healthy;
  $('#low-count').textContent = low;
  $('#out-count').textContent = out;
  $('#attention-count').textContent = low + out;

  // Recent Orders Table
  $('#recent-orders').innerHTML = state.orders.slice(0, 5).map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${escapeHTML(o.customer)}</td>
      <td>${dateShort(o.createdAt)}</td>
      <td><strong>${money(orderTotal(o))}</strong></td>
      <td>${statusBadge(o.status)}</td>
    </tr>
  `).join('') || emptyRow(5, 'No orders yet.');

  // Top Selling Products
  const top = [...state.products]
    .sort((a, b) => (b.sold || 0) - (a.sold || 0))
    .slice(0, 5);

  $('#top-products').innerHTML = top.map((p, i) => `
    <div class="top-product">
      <div class="product-thumb">${iconFor(p.category)}</div>
      <div class="top-product-info">
        <strong>${escapeHTML(p.name)}</strong>
        <small>${p.sold || 0} units sold</small>
      </div>
      <b>#${i + 1}</b>
    </div>
  `).join('') || '<div class="empty-state">No sales data yet.</div>';
}

// Search, filter, sort, and display the product list.
function renderProducts() {
  const q = ($('#product-search')?.value || '').toLowerCase();
  const cat = $('#product-category')?.value || '';
  const sort = $('#product-sort')?.value || 'newest';

  const cats = [...new Set(state.products.map(p => p.category))].sort();
  const select = $('#product-category');

  if (select) {
    const current = select.value;
    select.innerHTML = '<option value="">All categories</option>' + cats.map(c => `<option>${escapeHTML(c)}</option>`).join('');
    select.value = cats.includes(current) ? current : '';
  }

  let list = state.products.filter(p => {
    const matchesCat = !cat || p.category === cat;
    const matchesSearch = `${p.name} ${p.sku}`.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const sorts = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'stock-asc': (a, b) => a.stock - b.stock,
    'stock-desc': (a, b) => b.stock - a.stock,
    'name-asc': (a, b) => a.name.localeCompare(b.name),
    'newest': (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  };
  list.sort(sorts[sort]);

  $('#product-count').textContent = `${list.length} products`;
  $('#products-table').innerHTML = list.map(p => `
    <tr>
      <td>${productCell(p)}</td>
      <td>${escapeHTML(p.sku)}</td>
      <td>${escapeHTML(p.category)}</td>
      <td><strong>${money(p.price)}</strong></td>
      <td>${p.stock}</td>
      <td>${stockBadge(p)}</td>
      <td>
        <div class="row-actions">
          <button class="small-action" data-edit-product="${p.id}">Edit</button>
          <button class="small-action danger-action" data-delete-product="${p.id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('') || emptyRow(7, 'No products match your search.');
}

// Display stock levels, stock health, and adjustment history.
function renderInventory() {
  const counts = { healthy: 0, low: 0, out: 0 };
  state.products.forEach(p => counts[stockStatus(p)]++);

  const summaryCards = [
    ['Healthy stock', counts.healthy, 'Products above threshold'],
    ['Low stock', counts.low, 'At or below threshold'],
    ['Out of stock', counts.out, 'Needs immediate restock']
  ];

  $('#inventory-summary').innerHTML = summaryCards.map(x => `
    <div class="inventory-card">
      <span>${x[0]}</span>
      <strong>${x[1]}</strong>
      <small>${x[2]}</small>
    </div>
  `).join('');

  const q = ($('#inventory-search')?.value || '').toLowerCase();
  const filter = $('#inventory-filter')?.value || 'all';

  const list = state.products.filter(p => {
    const matchesSearch = `${p.name} ${p.sku}`.toLowerCase().includes(q);
    const matchesFilter = filter === 'all' || stockStatus(p) === filter;
    return matchesSearch && matchesFilter;
  });

  $('#inventory-count').textContent = `${list.length} products`;
  $('#inventory-table').innerHTML = list.map(p => {
    const barPct = p.threshold === 0
      ? (p.stock ? 100 : 0)
      : Math.min(100, (p.stock / Math.max(p.threshold * 3, 1)) * 100);

    return `
      <tr>
        <td>${productCell(p)}</td>
        <td>${escapeHTML(p.sku)}</td>
        <td><strong>${p.stock}</strong></td>
        <td>${p.threshold}</td>
        <td>
          <div class="stock-progress">
            <span style="width:${barPct}%"></span>
          </div>
        </td>
        <td>${stockBadge(p)}</td>
        <td>
          <button class="small-action" data-adjust-product="${p.id}">Adjust</button>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(7, 'No products in this stock filter.');

  $('#stock-history').innerHTML = state.stockHistory.slice(0, 10).map(h => `
    <tr>
      <td>${dateTime(h.timestamp)}</td>
      <td>${escapeHTML(h.productName)}</td>
      <td>${h.type === 'increase' ? 'Stock in' : 'Stock out'}</td>
      <td class="${h.change > 0 ? 'change-positive' : 'change-negative'}">
        ${h.change > 0 ? '+' : ''}${h.change}
      </td>
      <td>${escapeHTML(h.reason)}</td>
    </tr>
  `).join('') || emptyRow(5, 'No stock adjustments yet.');
}

// Display customer orders and available order actions.
function renderOrders() {
  const counts = ['Pending', 'Processing', 'Completed', 'Cancelled'].map(status => [
    status,
    state.orders.filter(o => o.status === status).length
  ]);

  $('#order-summary').innerHTML = counts.slice(0, 3).map(x => `
    <div class="order-stat">
      <span>${x[0]} orders</span>
      <strong>${x[1]}</strong>
    </div>
  `).join('');

  const q = ($('#order-search')?.value || '').toLowerCase();
  const filter = $('#order-status-filter')?.value || 'all';

  const list = state.orders.filter(o => {
    const matchesFilter = filter === 'all' || o.status === filter;
    const matchesSearch = `${o.id} ${o.customer} ${o.email}`.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  $('#order-count').textContent = `${list.length} orders`;
  $('#orders-table').innerHTML = list.map(o => {
    const canModify = o.status !== 'Cancelled' && o.status !== 'Completed';
    return `
      <tr>
        <td><strong>${o.id}</strong></td>
        <td>
          <strong>${escapeHTML(o.customer)}</strong>
          <small class="muted-cell">${escapeHTML(o.email)}</small>
        </td>
        <td>${orderUnits(o)} items</td>
        <td>${dateShort(o.createdAt)}</td>
        <td><strong>${money(orderTotal(o))}</strong></td>
        <td>${statusBadge(o.status)}</td>
        <td>
          <div class="row-actions">
            <button class="small-action" data-view-order="${o.id}">View</button>
            ${canModify ? `
              <button class="small-action" data-update-order="${o.id}">Update</button>
              <button class="small-action danger-action" data-cancel-order="${o.id}">Cancel</button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(7, 'No orders match your filters.');
}

// Display the activity log with search and type filters.
function renderActivities() {
  const q = ($('#activity-search')?.value || '').toLowerCase();
  const filter = $('#activity-filter')?.value || 'all';

  const list = state.activities.filter(a => {
    const matchesFilter = filter === 'all' || a.type === filter;
    const matchesSearch = a.description.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  $('#activity-count').textContent = `${list.length} activities`;
  $('#activity-list').innerHTML = list.map(a => {
    const icon = a.type === 'order' ? '▧' : a.type === 'inventory' ? '▤' : '▣';
    return `
      <div class="activity-item">
        <div class="activity-icon ${a.type}">${icon}</div>
        <div class="activity-copy">
          <strong>${escapeHTML(a.description)}</strong>
          <small>${dateTime(a.timestamp)}</small>
        </div>
        <span class="activity-type">${a.type}</span>
      </div>
    `;
  }).join('') || '<div class="empty-state">No activities found.</div>';
}

/* ================= NAVIGATION & MODALS ================= */

// Switch between dashboard pages and update the navigation state.
function showPage(page) {
  if (!$('#page-' + page)) return;
  currentPage = page;

  $$('.page').forEach(p => p.classList.toggle('active', p.id === `page-${page}`));
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));

  $('#breadcrumb-current').textContent = page[0].toUpperCase() + page.slice(1);
  $('#sidebar').classList.remove('open');
  render();
}

// Open the shared dialog and attach the form submit handler.
function openModal(title, body, onSubmit, eyebrow = 'STOCKFLOW') {
  modalSubmit = onSubmit;
  $('#modal-submit').type = 'submit';
  $('#modal-submit').onclick = null;
  $('#modal-submit').textContent = 'Save changes';
  $('#modal-title').textContent = title;
  $('#modal-eyebrow').textContent = eyebrow;
  $('#modal-body').innerHTML = body;
  $('#modal').showModal();
}

// Close the dialog and clear its current submit handler.
function closeModal() {
  $('#modal').close();
  modalSubmit = null;
}

// Generate the reusable add/edit product form fields.
function productForm(p = {}) {
  return `
    <div class="form-grid">
      <div class="field full">
        <label for="f-name">Product name *</label>
        <input id="f-name" name="name" required minlength="2" maxlength="80" value="${escapeHTML(p.name || '')}" placeholder="e.g. Wireless Headphones">
      </div>
      <div class="field">
        <label for="f-sku">SKU *</label>
        <input id="f-sku" name="sku" required pattern="[A-Za-z0-9-]{3,24}" maxlength="24" value="${escapeHTML(p.sku || '')}" placeholder="AUD-001">
      </div>
      <div class="field">
        <label for="f-category">Category *</label>
        <input id="f-category" name="category" required list="category-options" value="${escapeHTML(p.category || '')}" placeholder="Electronics">
        <datalist id="category-options">
          <option>Electronics</option>
          <option>Home & Living</option>
          <option>Kitchen</option>
          <option>Accessories</option>
        </datalist>
      </div>
      <div class="field">
        <label for="f-price">Price (BDT) *</label>
        <input id="f-price" name="price" type="number" min="0.01" step="0.01" required value="${p.price ?? ''}" placeholder="1200">
      </div>
      <div class="field">
        <label for="f-stock">Stock quantity *</label>
        <input id="f-stock" name="stock" type="number" min="0" step="1" required value="${p.stock ?? 0}">
      </div>
      <div class="field full">
        <label for="f-threshold">Low-stock threshold *</label>
        <input id="f-threshold" name="threshold" type="number" min="0" step="1" required value="${p.threshold ?? 5}">
        <span class="field-hint">A product is considered low stock when quantity is at or below this value.</span>
      </div>
    </div>
  `;
}

// Open the product form and save a new or edited product.
function openProduct(p = null) {
  openModal(p ? 'Edit product' : 'Add product', productForm(p || {}), form => {
    const data = Object.fromEntries(new FormData(form));
    saveProduct(state, data, p?.id || null);
    persist();
    render();
    toast(p ? 'Product updated.' : 'Product created.');
    closeModal();
  }, 'PRODUCT MANAGEMENT');
}

// Open the inventory adjustment form for a selected product.
function openAdjust(productId = null) {
  const options = state.products.map(p => `
    <option value="${p.id}" ${p.id === productId ? 'selected' : ''}>
      ${escapeHTML(p.name)} · ${p.stock} in stock
    </option>
  `).join('');

  const body = `
    <div class="field">
      <label for="a-product">Product *</label>
      <select id="a-product" required>${options}</select>
    </div>
    <div class="field">
      <label for="a-quantity">Quantity change *</label>
      <input id="a-quantity" type="number" step="1" required placeholder="e.g. 10 or -3">
      <span class="field-hint">Use a positive number to add stock and a negative number to remove stock.</span>
    </div>
    <div class="field">
      <label for="a-reason">Reason</label>
      <input id="a-reason" maxlength="100" placeholder="Supplier restock, damaged items...">
    </div>
  `;

  openModal('Adjust inventory', body, () => {
    adjustStock(state, {
      productId: $('#a-product').value,
      quantity: $('#a-quantity').value,
      reason: $('#a-reason').value
    });
    persist();
    render();
    toast('Inventory adjusted successfully.');
    closeModal();
  }, 'INVENTORY');
}

// Build and submit a customer order with one or more products.
function openOrder() {
  const lineHTML = () => `
    <div class="line-row">
      <select class="order-product" required>
        <option value="">Select a product</option>
        ${state.products.map(p => `
          <option value="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
            ${escapeHTML(p.name)} · ${money(p.price)} · ${p.stock} left
          </option>
        `).join('')}
      </select>
      <input class="order-qty" type="number" min="1" step="1" value="1" required aria-label="Quantity">
      <button type="button" class="remove-line" aria-label="Remove item">×</button>
    </div>
  `;

  const body = `
    <div class="form-grid">
      <div class="field">
        <label for="o-customer">Customer name *</label>
        <input id="o-customer" required minlength="2" placeholder="Customer name">
      </div>
      <div class="field">
        <label for="o-email">Customer email *</label>
        <input id="o-email" type="email" required placeholder="name@example.com">
      </div>
    </div>
    <div class="field">
      <label>Order items *</label>
      <div id="order-lines"></div>
      <button class="add-line" type="button" id="add-order-line">＋ Add another product</button>
    </div>
    <div class="order-total-preview">
      <span>Estimated total</span>
      <strong id="order-preview">৳0</strong>
    </div>
    <p class="field-hint">Creating this order reserves stock immediately. Cancelled orders restore stock exactly once.</p>
  `;

  openModal('Create customer order', body, () => {
    const lines = $$('.line-row').map(row => ({
      productId: row.querySelector('.order-product').value,
      quantity: row.querySelector('.order-qty').value
    }));

    createOrder(state, {
      customer: $('#o-customer').value,
      email: $('#o-email').value,
      lines
    });
    persist();
    render();
    toast('Order created and stock reserved.');
    closeModal();
  }, 'ORDER MANAGEMENT');

  const container = $('#order-lines');

  function updatePreview() {
    const total = $$('.line-row').reduce((sum, row) => {
      const p = state.products.find(x => x.id === row.querySelector('.order-product').value);
      const qty = Number(row.querySelector('.order-qty').value || 0);
      return sum + (p ? p.price * qty : 0);
    }, 0);
    $('#order-preview').textContent = money(total);
  }

  const add = () => {
    container.insertAdjacentHTML('beforeend', lineHTML());
    updatePreview();
  };

  add();
  $('#add-order-line').addEventListener('click', add);

  container.addEventListener('click', e => {
    if (e.target.classList.contains('remove-line')) {
      if (container.children.length > 1) {
        e.target.closest('.line-row').remove();
      }
      updatePreview();
    }
  });

  container.addEventListener('input', updatePreview);
  container.addEventListener('change', updatePreview);
}

// Show the selected order's customer and item details.
function viewOrder(id) {
  const o = state.orders.find(x => x.id === id);
  if (!o) return;

  const lines = o.items.map(i => `
    <tr>
      <td>
        ${escapeHTML(i.name)}
        <small class="muted-cell">${escapeHTML(i.sku)}</small>
      </td>
      <td>${i.quantity}</td>
      <td>${money(i.price)}</td>
      <td><strong>${money(i.price * i.quantity)}</strong></td>
    </tr>
  `).join('');

  const body = `
    <div class="order-detail-top">
      <div>
        <span class="muted-cell">CUSTOMER</span>
        <strong>${escapeHTML(o.customer)}</strong>
        <small>${escapeHTML(o.email)}</small>
      </div>
      <div>${statusBadge(o.status)}</div>
    </div>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>ITEM</th>
            <th>QTY</th>
            <th>PRICE</th>
            <th>SUBTOTAL</th>
          </tr>
        </thead>
        <tbody>${lines}</tbody>
      </table>
    </div>
    <div class="order-total-preview">
      <span>Order total · ${dateTime(o.createdAt)}</span>
      <strong>${money(orderTotal(o))}</strong>
    </div>
  `;

  openModal(`Order ${o.id}`, body, () => closeModal(), 'ORDER DETAILS');
  $('#modal-submit').textContent = 'Close';
  $('#modal-submit').type = 'button';
  $('#modal-submit').onclick = closeModal;
}

// Ask for confirmation before running a destructive action.
function confirmAction(message, action) {
  if (window.confirm(message)) {
    try {
      action();
      persist();
      render();
    } catch (error) {
      toast(error.message, 'error');
    }
  }
}

// Convert rows into a downloadable CSV file.
function exportCSV(filename, rows) {
  const csv = rows
    .map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
  toast('CSV export downloaded.');
}

/* ================= EVENT LISTENERS & INITIALIZATION ================= */

// Navigation & Theme
$$('.nav-item').forEach(b => b.addEventListener('click', () => showPage(b.dataset.page)));
$$('[data-page]').filter(b => !b.classList.contains('nav-item')).forEach(b => {
  b.addEventListener('click', () => showPage(b.dataset.page));
});
$$('[data-go]').forEach(b => {
  b.addEventListener('click', () => {
    showPage(b.dataset.go);
    if (b.dataset.action === 'new-order') openOrder();
  });
});

$('#mobile-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

$('#theme-toggle').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('stockflow_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
});
if (localStorage.getItem('stockflow_theme') === 'dark') {
  document.body.classList.add('dark');
}

// Top Action Buttons & Modals
$('#add-product').addEventListener('click', () => openProduct());
$('#create-order').addEventListener('click', openOrder);
$('#adjust-stock').addEventListener('click', () => openAdjust());

$('#modal-close').addEventListener('click', closeModal);
$('#modal-cancel').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => {
  if (e.target === $('#modal')) closeModal();
});

$('#modal-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!e.currentTarget.reportValidity()) return;
  try {
    modalSubmit?.(e.currentTarget);
  } catch (error) {
    toast(error.message, 'error');
  }
});

// Table Delegated Actions
$('#products-table').addEventListener('click', e => {
  const edit = e.target.closest('[data-edit-product]');
  const del = e.target.closest('[data-delete-product]');

  if (edit) {
    const p = state.products.find(x => x.id === edit.dataset.editProduct);
    if (p) openProduct(p);
  }

  if (del) {
    const p = state.products.find(x => x.id === del.dataset.deleteProduct);
    if (p) {
      confirmAction(`Delete ${p.name}? This cannot be undone.`, () => {
        const hasActiveOrders = state.orders.some(
          o => o.status !== 'Cancelled' && o.items.some(i => i.productId === p.id)
        );
        if (hasActiveOrders) {
          throw Error('This product is referenced by an active order and cannot be deleted.');
        }
        state.products = state.products.filter(x => x.id !== p.id);
        addActivity(state, 'product', `Product ${p.name} deleted`);
        toast('Product deleted.');
      });
    }
  }
});

$('#inventory-table').addEventListener('click', e => {
  const b = e.target.closest('[data-adjust-product]');
  if (b) openAdjust(b.dataset.adjustProduct);
});

$('#orders-table').addEventListener('click', e => {
  const view = e.target.closest('[data-view-order]');
  const update = e.target.closest('[data-update-order]');
  const cancel = e.target.closest('[data-cancel-order]');

  if (view) viewOrder(view.dataset.viewOrder);

  if (update) {
    const o = state.orders.find(x => x.id === update.dataset.updateOrder);
    if (!o) return;

    const next = window.prompt(
      `Current status: ${o.status}\nEnter next status: Pending, Processing, Completed`,
      'Processing'
    );
    if (next !== null) {
      try {
        updateOrderStatus(state, o.id, next.trim());
        persist();
        render();
        toast('Order status updated.');
      } catch (error) {
        toast(error.message, 'error');
      }
    }
  }

  if (cancel) {
    const o = state.orders.find(x => x.id === cancel.dataset.cancelOrder);
    if (o) {
      confirmAction(`Cancel ${o.id}? Its reserved stock will be restored once.`, () => {
        cancelOrder(state, o.id);
        toast('Order cancelled and stock restored.');
      });
    }
  }
});

// Search & Filter Inputs
const filterBindings = [
  ['product-search', renderProducts],
  ['product-category', renderProducts],
  ['product-sort', renderProducts],
  ['inventory-search', renderInventory],
  ['inventory-filter', renderInventory],
  ['order-search', renderOrders],
  ['order-status-filter', renderOrders],
  ['activity-search', renderActivities],
  ['activity-filter', renderActivities]
];

for (const [id, fn] of filterBindings) {
  $('#' + id).addEventListener('input', fn);
  $('#' + id).addEventListener('change', fn);
}

// CSV Exports & Help
$('#export-report').addEventListener('click', () => {
  const reportRows = [
    ['Product', 'SKU', 'Category', 'Price BDT', 'Stock', 'Threshold', 'Units sold'],
    ...state.products.map(p => [p.name, p.sku, p.category, p.price, p.stock, p.threshold, p.sold || 0]),
    [],
    ['Order', 'Customer', 'Status', 'Date', 'Total BDT'],
    ...state.orders.map(o => [o.id, o.customer, o.status, o.createdAt, orderTotal(o)])
  ];
  exportCSV('stockflow-report.csv', reportRows);
});

$('#export-activities').addEventListener('click', () => {
  const activityRows = [
    ['Timestamp', 'Type', 'Description'],
    ...state.activities.map(a => [a.timestamp, a.type, a.description])
  ];
  exportCSV('stockflow-activities.csv', activityRows);
});

$('#help-link').addEventListener('click', e => {
  e.preventDefault();
  alert(
    'Quick guide:\n' +
    '1. Add products in Products.\n' +
    '2. Adjust quantities in Inventory.\n' +
    '3. Create customer orders in Orders.\n' +
    '4. Orders reserve stock; cancelling restores it once.\n' +
    '5. Dashboard and Activity Log update automatically.'
  );
});

// Initial Render
render();
$('#app-loading')?.remove();
