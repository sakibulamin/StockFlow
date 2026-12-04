// StockFlow business rules. These functions update data without directly changing the page UI.

/* ================= FORMATTERS & HELPERS ================= */

export const money = value => {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
};

export const dateTime = value => {
  return new Intl.DateTimeFormat('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
};

export const dateShort = value => {
  return new Intl.DateTimeFormat('en-BD', {
    day: '2-digit',
    month: 'short'
  }).format(new Date(value));
};

export const escapeHTML = value => {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, c => map[c]);
};

export const orderTotal = order => {
  return order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
};

export const orderUnits = order => {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
};

export const stockStatus = product => {
  if (product.stock === 0) return 'out';
  if (product.stock <= product.threshold) return 'low';
  return 'healthy';
};

export const statusBadge = status => {
  return `<span class="status status-${status.toLowerCase()}">${status}</span>`;
};

/* ================= ACTIVITY & DASHBOARD STATS ================= */

// Add a timestamped record to the activity log and keep the newest 500 entries.
export function addActivity(state, type, description) {
  state.activities.unshift({
    id: crypto.randomUUID(),
    type,
    description,
    timestamp: new Date().toISOString()
  });
  state.activities = state.activities.slice(0, 500);
}

// Calculate the values displayed in the dashboard summary cards.
export function dashboardStats(state) {
  const completed = state.orders.filter(o => o.status === 'Completed');
  const revenue = completed.reduce((s, o) => s + orderTotal(o), 0);
  const low = state.products.filter(p => stockStatus(p) === 'low').length;
  const out = state.products.filter(p => stockStatus(p) === 'out').length;
  const units = state.products.reduce((s, p) => s + p.stock, 0);

  return {
    products: state.products.length,
    orders: state.orders.length,
    revenue,
    low,
    out,
    units,
    completed: completed.length
  };
}

/* ================= ORDER MANAGEMENT ================= */

// Validate an order, check available stock, deduct quantities, and save the order.
export function createOrder(state, { customer, email, lines }) {
  if (!customer.trim()) throw Error('Customer name is required.');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw Error('Enter a valid customer email.');
  if (!lines.length) throw Error('Add at least one product to the order.');

  const merged = new Map();

  for (const line of lines) {
    const p = state.products.find(x => x.id === line.productId);
    const qty = Number(line.quantity);

    if (!p) throw Error('A selected product no longer exists.');
    if (!Number.isInteger(qty) || qty < 1) throw Error('Quantity must be a positive whole number.');

    merged.set(p.id, (merged.get(p.id) || 0) + qty);
  }

  for (const [id, qty] of merged) {
    const p = state.products.find(x => x.id === id);
    if (p.stock < qty) {
      throw Error(`Insufficient stock for ${p.name}. Available: ${p.stock}.`);
    }
  }

  const items = [...merged].map(([id, quantity]) => {
    const p = state.products.find(x => x.id === id);
    return {
      productId: p.id,
      name: p.name,
      sku: p.sku,
      price: p.price,
      quantity
    };
  });

  for (const item of items) {
    const p = state.products.find(x => x.id === item.productId);
    p.stock -= item.quantity;
    p.sold = (p.sold || 0) + item.quantity;

    state.stockHistory.unshift({
      id: crypto.randomUUID(),
      productId: p.id,
      productName: p.name,
      type: 'decrease',
      change: -item.quantity,
      reason: 'Order stock deduction',
      timestamp: new Date().toISOString()
    });
  }

  const order = {
    id: `ORD-${String(Date.now()).slice(-6)}`,
    customer: customer.trim(),
    email: email.trim(),
    items,
    status: 'Pending',
    createdAt: new Date().toISOString(),
    stockRestored: false
  };

  state.orders.unshift(order);
  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
  addActivity(state, 'order', `New order ${order.id} created for ${order.customer}; ${totalUnits} unit(s) reserved`);

  return order;
}

// Cancel an order and restore its reserved stock only once.
export function cancelOrder(state, orderId) {
  const o = state.orders.find(x => x.id === orderId);

  if (!o) throw Error('Order not found.');
  if (o.status === 'Cancelled') throw Error('This order is already cancelled.');
  if (o.status === 'Completed') throw Error('Completed orders cannot be cancelled.');

  if (!o.stockRestored) {
    for (const item of o.items) {
      const p = state.products.find(x => x.id === item.productId);
      if (p) {
        p.stock += item.quantity;
        p.sold = Math.max(0, (p.sold || 0) - item.quantity);

        state.stockHistory.unshift({
          id: crypto.randomUUID(),
          productId: p.id,
          productName: p.name,
          type: 'increase',
          change: item.quantity,
          reason: `Cancelled ${o.id} — stock restored`,
          timestamp: new Date().toISOString()
        });
      }
    }
    o.stockRestored = true;
  }

  o.status = 'Cancelled';
  addActivity(state, 'order', `Order ${o.id} cancelled; stock restored once`);
}

// Change an order status while enforcing the allowed status rules.
export function updateOrderStatus(state, orderId, next) {
  const o = state.orders.find(x => x.id === orderId);

  if (!o) throw Error('Order not found.');
  if (o.status === 'Cancelled') throw Error('Cancelled orders cannot be updated.');
  if (o.status === 'Completed' && next !== 'Completed') {
    throw Error('Completed orders cannot move back to another status.');
  }
  if (!['Pending', 'Processing', 'Completed'].includes(next)) {
    throw Error('Invalid order status.');
  }
  if (o.status === next) return;

  o.status = next;
  addActivity(state, 'order', `Order ${o.id} status changed to ${next}`);
}

/* ================= INVENTORY & PRODUCT MANAGEMENT ================= */

// Increase or decrease stock while preventing negative inventory.
export function adjustStock(state, { productId, quantity, reason }) {
  const p = state.products.find(x => x.id === productId);
  if (!p) throw Error('Product not found.');

  const amount = Number(quantity);
  if (!Number.isInteger(amount) || amount === 0) {
    throw Error('Enter a non-zero whole number. Use positive to add and negative to remove.');
  }
  if (p.stock + amount < 0) {
    throw Error(`Cannot reduce stock below zero. Available: ${p.stock}.`);
  }

  p.stock += amount;

  state.stockHistory.unshift({
    id: crypto.randomUUID(),
    productId: p.id,
    productName: p.name,
    type: amount > 0 ? 'increase' : 'decrease',
    change: amount,
    reason: reason.trim() || 'Manual adjustment',
    timestamp: new Date().toISOString()
  });

  const actionText = amount > 0 ? 'increased' : 'decreased';
  const sign = amount > 0 ? '+' : '';
  addActivity(state, 'inventory', `Stock ${actionText} for ${p.name} (${sign}${amount} units)`);
}

// Validate and create or update a product record.
export function saveProduct(state, data, id = null) {
  const name = data.name.trim();
  const sku = data.sku.trim().toUpperCase();
  const category = data.category.trim();
  const price = Number(data.price);
  const stock = Number(data.stock);
  const threshold = Number(data.threshold);

  if (name.length < 2) throw Error('Product name must contain at least 2 characters.');
  if (!/^[A-Z0-9-]{3,24}$/.test(sku)) {
    throw Error('SKU must be 3–24 characters (letters, numbers or hyphens).');
  }
  if (!category) throw Error('Select a category.');
  if (!Number.isFinite(price) || price <= 0) throw Error('Price must be greater than zero.');
  if (!Number.isInteger(stock) || stock < 0) throw Error('Stock must be a non-negative whole number.');
  if (!Number.isInteger(threshold) || threshold < 0) throw Error('Threshold must be a non-negative whole number.');

  if (state.products.some(p => p.sku.toUpperCase() === sku && p.id !== id)) {
    throw Error('SKU already exists. Each product must have a unique SKU.');
  }

  if (id) {
    const p = state.products.find(x => x.id === id);
    if (!p) throw Error('Product not found.');

    const stockDelta = stock - p.stock;
    Object.assign(p, { name, sku, category, price, stock, threshold });

    if (stockDelta !== 0) {
      const sign = stockDelta > 0 ? '+' : '';
      state.stockHistory.unshift({
        id: crypto.randomUUID(),
        productId: p.id,
        productName: p.name,
        type: stockDelta > 0 ? 'increase' : 'decrease',
        change: stockDelta,
        reason: 'Product details updated',
        timestamp: new Date().toISOString()
      });
      addActivity(state, 'inventory', `Stock adjusted for ${p.name} (${sign}${stockDelta} units) through product update`);
    }

    addActivity(state, 'product', `Product ${name} updated`);
    return p;
  }

  const p = {
    id: crypto.randomUUID(),
    name,
    sku,
    category,
    price,
    stock,
    threshold,
    sold: 0,
    createdAt: new Date().toISOString()
  };

  state.products.unshift(p);
  addActivity(state, 'product', `Product ${name} created`);
  return p;
}
