// Demo data used when StockFlow is opened for the first time in a browser.
const ago = (days, hours = 10) => {
  return new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();
};

// Create the initial products, orders, activities, and stock history.
export function createSeedState() {
  const rawProducts = [
    ['p-1001', 'Wireless Headphones', 'AUD-001', 'Electronics', 2490, 42, 10, 28],
    ['p-1002', 'Minimal Desk Lamp', 'HOM-014', 'Home & Living', 1850, 8, 10, 16],
    ['p-1003', 'Ceramic Coffee Mug', 'KIT-008', 'Kitchen', 490, 120, 20, 44],
    ['p-1004', 'Classic Backpack', 'BAG-021', 'Accessories', 3290, 0, 8, 12],
    ['p-1005', 'Smart Watch Pro', 'ELC-032', 'Electronics', 5990, 18, 5, 31],
    ['p-1006', 'Cotton Throw Pillow', 'HOM-019', 'Home & Living', 890, 6, 10, 9],
    ['p-1007', 'Insulated Water Bottle', 'KIT-013', 'Kitchen', 750, 76, 15, 25],
    ['p-1008', 'Leather Card Holder', 'ACC-004', 'Accessories', 1290, 33, 8, 18],
    ['p-1009', 'Bluetooth Speaker', 'ELC-041', 'Electronics', 2190, 14, 8, 21],
    ['p-1010', 'Travel Organizer Set', 'BAG-028', 'Accessories', 990, 3, 8, 7],
    ['p-1011', 'Bamboo Cutting Board', 'KIT-018', 'Kitchen', 1150, 51, 12, 15],
    ['p-1012', 'Linen Cushion Cover', 'HOM-025', 'Home & Living', 690, 27, 10, 11]
  ];

  const products = rawProducts.map(([id, name, sku, category, price, stock, threshold, sold], i) => ({
    id,
    name,
    sku,
    category,
    price,
    stock,
    threshold,
    sold,
    createdAt: ago(30 - i)
  }));

  const orders = [
    {
      id: 'ORD-2084',
      customer: 'Nadia Rahman',
      email: 'nadia@example.test',
      items: [
        { productId: 'p-1001', name: 'Wireless Headphones', sku: 'AUD-001', price: 2490, quantity: 1 },
        { productId: 'p-1003', name: 'Ceramic Coffee Mug', sku: 'KIT-008', price: 490, quantity: 2 }
      ],
      status: 'Completed',
      createdAt: ago(0, 2)
    },
    {
      id: 'ORD-2083',
      customer: 'Tanvir Ahmed',
      email: 'tanvir@example.test',
      items: [
        { productId: 'p-1005', name: 'Smart Watch Pro', sku: 'ELC-032', price: 5990, quantity: 1 }
      ],
      status: 'Processing',
      createdAt: ago(0, 5)
    },
    {
      id: 'ORD-2082',
      customer: 'Maliha Islam',
      email: 'maliha@example.test',
      items: [
        { productId: 'p-1007', name: 'Insulated Water Bottle', sku: 'KIT-013', price: 750, quantity: 2 },
        { productId: 'p-1008', name: 'Leather Card Holder', sku: 'ACC-004', price: 1290, quantity: 1 }
      ],
      status: 'Pending',
      createdAt: ago(1, 3)
    },
    {
      id: 'ORD-2081',
      customer: 'Arif Hossain',
      email: 'arif@example.test',
      items: [
        { productId: 'p-1002', name: 'Minimal Desk Lamp', sku: 'HOM-014', price: 1850, quantity: 1 }
      ],
      status: 'Cancelled',
      createdAt: ago(1, 8),
      stockRestored: true
    },
    {
      id: 'ORD-2080',
      customer: 'Samira Noor',
      email: 'samira@example.test',
      items: [
        { productId: 'p-1009', name: 'Bluetooth Speaker', sku: 'ELC-041', price: 2190, quantity: 2 }
      ],
      status: 'Completed',
      createdAt: ago(2, 2)
    },
    {
      id: 'ORD-2079',
      customer: 'Fahim Chowdhury',
      email: 'fahim@example.test',
      items: [
        { productId: 'p-1011', name: 'Bamboo Cutting Board', sku: 'KIT-018', price: 1150, quantity: 1 },
        { productId: 'p-1012', name: 'Linen Cushion Cover', sku: 'HOM-025', price: 690, quantity: 2 }
      ],
      status: 'Completed',
      createdAt: ago(3, 4)
    },
    {
      id: 'ORD-2078',
      customer: 'Raisa Karim',
      email: 'raisa@example.test',
      items: [
        { productId: 'p-1004', name: 'Classic Backpack', sku: 'BAG-021', price: 3290, quantity: 1 }
      ],
      status: 'Cancelled',
      createdAt: ago(4, 1),
      stockRestored: true
    },
    {
      id: 'ORD-2077',
      customer: 'Imran Kabir',
      email: 'imran@example.test',
      items: [
        { productId: 'p-1006', name: 'Cotton Throw Pillow', sku: 'HOM-019', price: 890, quantity: 2 }
      ],
      status: 'Completed',
      createdAt: ago(5, 2)
    },
    {
      id: 'ORD-2076',
      customer: 'Nusrat Jahan',
      email: 'nusrat@example.test',
      items: [
        { productId: 'p-1001', name: 'Wireless Headphones', sku: 'AUD-001', price: 2490, quantity: 1 }
      ],
      status: 'Completed',
      createdAt: ago(6, 2)
    }
  ];

  const activities = [
    { id: 'a-1', type: 'order', description: 'Order ORD-2084 marked as completed', timestamp: ago(0, 2) },
    { id: 'a-2', type: 'order', description: 'New order ORD-2084 created for Nadia Rahman', timestamp: ago(0, 3) },
    { id: 'a-3', type: 'inventory', description: 'Stock adjusted for Minimal Desk Lamp (−2 units)', timestamp: ago(0, 7) },
    { id: 'a-4', type: 'product', description: 'Product Smart Watch Pro updated', timestamp: ago(1, 1) },
    { id: 'a-5', type: 'order', description: 'Order ORD-2083 created for Tanvir Ahmed', timestamp: ago(0, 5) },
    { id: 'a-6', type: 'order', description: 'Order ORD-2081 cancelled; 1 unit restored', timestamp: ago(1, 8) }
  ];

  const stockHistory = [
    { id: 's-1', productId: 'p-1002', productName: 'Minimal Desk Lamp', type: 'decrease', change: -2, reason: 'Damaged stock', timestamp: ago(0, 7) },
    { id: 's-2', productId: 'p-1003', productName: 'Ceramic Coffee Mug', type: 'increase', change: 20, reason: 'Supplier restock', timestamp: ago(1, 2) },
    { id: 's-3', productId: 'p-1001', productName: 'Wireless Headphones', type: 'decrease', change: -1, reason: 'Order ORD-2084', timestamp: ago(0, 3) }
  ];

  return {
    products,
    orders,
    activities,
    stockHistory,
    createdAt: new Date().toISOString()
  };
}
