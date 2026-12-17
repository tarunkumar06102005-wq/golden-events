const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
// Vercel's deployment filesystem is read-only; only the OS temp dir is writable there.
// Data in it is per-instance and ephemeral, so durable storage needs a database.
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'golden-events-data')
  : path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory and seed files exist
function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PRODUCTS_FILE)) {
    const seedProducts = require('./seed-products.json');
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(seedProducts, null, 2));
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2));
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

ensureDataFiles();

// GET /api/products - list with optional search, category, type, sort
app.get('/api/products', (req, res) => {
  let products = readJson(PRODUCTS_FILE);
  const { q, category, type, sort } = req.query;

  if (q) {
    const query = q.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
    );
  }
  if (category && category !== 'All') {
    products = products.filter((p) => p.category === category);
  }
  if (type && type !== 'All') {
    products = products.filter((p) => p.type === type);
  }
  if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);
  if (sort === 'rating') products.sort((a, b) => b.rating - a.rating);

  res.json(products);
});

// POST /api/products - add a new product (Admin)
app.post('/api/products', (req, res) => {
  const { name, category, price, mrp, stock, type, description, badge, variants } = req.body;
  if (!name || !category || !price) {
    return res.status(400).json({ error: 'Name, category, and price are required.' });
  }

  const products = readJson(PRODUCTS_FILE);
  const newProduct = {
    id: 'GE-' + Date.now(),
    name: String(name).trim(),
    category,
    price: Number(price),
    mrp: Number(mrp) || Math.round(Number(price) * 1.25),
    rating: 4.8,
    reviews: 1,
    stock: Number(stock) || 10,
    type: type || 'Buy',
    badge: badge || 'New Arrival',
    description: description || 'Premium event decoration accessory from Golden Events.',
    variants: Array.isArray(variants) && variants.length ? variants : ['Gold', 'Rose Gold', 'Ivory']
  };

  products.unshift(newProduct);
  writeJson(PRODUCTS_FILE, products);
  res.status(201).json(newProduct);
});

// PATCH /api/products/:id - update stock/price (Admin)
app.patch('/api/products/:id', (req, res) => {
  const products = readJson(PRODUCTS_FILE);
  const idx = products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });

  products[idx] = { ...products[idx], ...req.body };
  writeJson(PRODUCTS_FILE, products);
  res.json(products[idx]);
});

// DELETE /api/products/:id - remove product (Admin)
app.delete('/api/products/:id', (req, res) => {
  const products = readJson(PRODUCTS_FILE);
  const filtered = products.filter((p) => p.id !== req.params.id);
  if (filtered.length === products.length) {
    return res.status(404).json({ error: 'Product not found' });
  }
  writeJson(PRODUCTS_FILE, filtered);
  res.json({ deleted: true });
});

// GET /api/orders - list all orders
app.get('/api/orders', (req, res) => {
  res.json(readJson(ORDERS_FILE));
});

// POST /api/orders - create an order and decrement stock
app.post('/api/orders', (req, res) => {
  const { customer, items, paymentMethod, promoCode, eventDate } = req.body;
  if (!customer || !customer.name || !customer.phone || !customer.address) {
    return res.status(400).json({ error: 'Customer name, phone, and address are required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  const products = readJson(PRODUCTS_FILE);
  let subtotal = 0;

  for (const item of items) {
    const product = products.find((p) => p.id === item.id);
    if (!product) {
      return res.status(400).json({ error: `Product ${item.id} not found.` });
    }
    if (product.stock < item.qty) {
      return res.status(400).json({ error: `Insufficient stock for ${product.name}.` });
    }
    product.stock -= item.qty;
    subtotal += product.price * item.qty;
  }

  const discount = promoCode === 'GOLDEN10' ? Math.round(subtotal * 0.1) : 0;
  const deliveryFee = subtotal - discount >= 1999 ? 0 : 99;
  const total = subtotal - discount + deliveryFee;

  const order = {
    orderId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
    createdAt: new Date().toISOString(),
    status: 'Confirmed',
    customer,
    eventDate: eventDate || null,
    paymentMethod: paymentMethod || 'Cash on Delivery',
    items,
    subtotal,
    discount,
    deliveryFee,
    total
  };

  const orders = readJson(ORDERS_FILE);
  orders.unshift(order);

  writeJson(PRODUCTS_FILE, products);
  writeJson(ORDERS_FILE, orders);

  res.status(201).json(order);
});

// PATCH /api/orders/:orderId - update order status (Admin)
app.patch('/api/orders/:orderId', (req, res) => {
  const orders = readJson(ORDERS_FILE);
  const order = orders.find((o) => o.orderId === req.params.orderId);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (req.body.status) order.status = req.body.status;
  writeJson(ORDERS_FILE, orders);
  res.json(order);
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Golden Events store running at http://localhost:${PORT}`);
  });
}

module.exports = app;
