export const categoryTree = {
  'Engine Oil': ['Mineral Oil', 'Semi Synthetic', 'Fully Synthetic', '10W30', '10W40', '15W50', '20W50'],
  'Brake Oil': ['DOT 3', 'DOT 4', 'DOT 5'],
  Headlight: ['LED', 'Halogen', 'Projector'],
  Horn: ['Single Horn', 'Double Horn', 'Air Horn'],
  Battery: ['Dry Battery', 'Acid Battery'],
  Tires: ['Front Tire', 'Rear Tire', 'Tube'],
  Stickers: ['Body Sticker', 'Tank Sticker'],
  'Chain Set': ['Standard', 'Heavy Duty'],
  'Spark Plug': ['Copper', 'Iridium'],
  'Air Filter': ['Foam', 'Paper'],
  'Indicator Light': ['Front', 'Rear'],
  'Clutch Cable': ['Standard'],
  'Accelerator Cable': ['Standard'],
  'Brake Shoe': ['Front', 'Rear'],
  Mirror: ['Left', 'Right', 'Pair'],
  'Seat Cover': ['Regular', 'Premium'],
  'Handle Grip': ['Rubber', 'Foam'],
  'Side Mirror': ['Left', 'Right', 'Pair'],
  Helmet: ['Half Face', 'Full Face'],
  'Bike Accessories': ['Cover', 'Lock', 'Phone Holder'],
};

export const roles = {
  Admin: ['Dashboard', 'Categories', 'Products', 'Inventory', 'Purchases', 'Suppliers', 'Sales', 'Customers', 'Dues', 'Reports', 'Excel', 'Users', 'Trash Bin', 'Backup'],
  'Sales User': ['Dashboard', 'Products', 'Sales', 'Customers', 'Dues'],
  'Store Manager': ['Dashboard', 'Products', 'Inventory', 'Purchases', 'Customers', 'Reports', 'Excel', 'Backup'],
};

const today = new Date().toISOString().slice(0, 10);

export const initialProducts = [
  ['Engine Oil', 'Fully Synthetic', 'Motul', 'Motul 7100', '10W40', '1 Liter', 820, 980, 1150, 28, 8, '2027-02-20'],
  ['Engine Oil', 'Semi Synthetic', 'Shell', 'Advance AX7', '10W30', '1 Liter', 590, 720, 860, 16, 6, '2027-01-08'],
  ['Brake Oil', 'DOT 4', 'Castrol', 'React Performance', 'DOT 4', '250 ml', 210, 280, 350, 22, 10, '2028-03-14'],
  ['Headlight', 'LED', 'Osram', 'Night Racer LED', 'H4', 'Pair', 1050, 1300, 1600, 9, 5, ''],
  ['Horn', 'Double Horn', 'Roots', 'Vibrosonic', '12V', 'Pair', 520, 680, 850, 18, 6, ''],
  ['Battery', 'Dry Battery', 'Volta', 'MF Battery', '12V 5Ah', 'Unit', 1650, 1950, 2300, 7, 4, '2027-08-01'],
  ['Tires', 'Rear Tire', 'MRF', 'Nylogrip Zapper', '100/90-17', 'Unit', 2350, 2750, 3200, 11, 3, ''],
  ['Chain Set', 'Heavy Duty', 'RK', 'Gold Chain Kit', '428H', 'Set', 1350, 1620, 1950, 13, 5, ''],
  ['Spark Plug', 'Iridium', 'NGK', 'CR8EIX', '150cc', 'Unit', 780, 930, 1120, 31, 8, ''],
  ['Air Filter', 'Paper', 'Bajaj', 'Pulsar Air Filter', '150/180', 'Unit', 180, 240, 320, 14, 10, ''],
].map((item, index) => {
  const [category, subcategory, brand, productName, model, variant, purchasePrice, wholesalePrice, retailPrice, stockQuantity, minimumStockAlert, expiryDate] = item;
  return {
    id: `P-${index + 1}`,
    category,
    subcategory,
    brand,
    productName,
    model,
    variant,
    sku: `BP-${1000 + index}`,
    barcode: `88017${index + 420001}`,
    purchasePrice,
    wholesalePrice,
    retailPrice,
    profitPercentage: Math.round(((retailPrice - purchasePrice) / purchasePrice) * 100),
    stockQuantity,
    minimumStockAlert,
    manufacturingDate: index < 3 ? '2026-01-15' : '',
    expiryDate,
    purchaseDate: today,
    supplierName: index % 2 === 0 ? 'Motul Bangladesh Dealer' : 'Parts Hub Wholesale',
    description: `${brand} ${productName} for motorcycle workshop and retail sales.`,
    lastUpdated: today,
    image: [
      'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1571333250630-f0230c320b6d?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1615906655593-ad0386982a0f?auto=format&fit=crop&w=900&q=80',
    ][index % 3],
    stockHistory: [{ date: today, type: 'Opening Stock', quantity: stockQuantity, note: 'Initial product setup' }],
    purchaseHistory: [{ date: today, purchaseId: 'OPENING', supplierName: index % 2 === 0 ? 'Motul Bangladesh Dealer' : 'Parts Hub Wholesale', quantity: stockQuantity, purchasePrice }],
    salesHistory: [],
    priceHistory: [{ date: today, purchasePrice, wholesalePrice, retailPrice, note: 'Opening price' }],
  };
});

export const initialSales = [
  {
    id: 'INV-1001',
    date: today,
    createdBy: 'Sales User',
    customerName: 'Walk-in Customer',
    phone: '01700000000',
    address: 'Retail counter',
    paymentStatus: 'Paid',
    paidAmount: 2760,
    dueCollectionDate: '',
    discount: 100,
    vat: 5,
    items: [
      { productId: 'P-1', productName: 'Motul 7100', sku: 'BP-1000', quantity: 2, purchasePrice: 820, retailPrice: 1150 },
      { productId: 'P-10', productName: 'Pulsar Air Filter', sku: 'BP-1009', quantity: 1, purchasePrice: 180, retailPrice: 320 },
    ],
  },
  {
    id: 'INV-1002',
    date: today,
    createdBy: 'Sales User',
    customerName: 'Mizan Bike Care',
    phone: '01800000000',
    address: 'Mirpur, Dhaka',
    paymentStatus: 'Due',
    paidAmount: 1500,
    dueCollectionDate: today,
    discount: 0,
    vat: 0,
    items: [
      { productId: 'P-7', productName: 'Nylogrip Zapper', sku: 'BP-1006', quantity: 1, purchasePrice: 2350, retailPrice: 3200 },
    ],
  },
];

export const initialCustomers = [
  { id: 'C-1', name: 'Walk-in Customer', phone: '01700000000', address: 'Retail counter' },
  { id: 'C-2', name: 'Mizan Bike Care', phone: '01800000000', address: 'Mirpur, Dhaka' },
  { id: 'C-3', name: 'Rahim Workshop', phone: '01900000000', address: 'Uttara, Dhaka' },
];

export const initialSuppliers = [
  { id: 'S-1', name: 'Motul Bangladesh Dealer', phone: '01711000000', address: 'Tejgaon, Dhaka', dueAmount: 12000 },
  { id: 'S-2', name: 'Parts Hub Wholesale', phone: '01822000000', address: 'Nawabpur, Dhaka', dueAmount: 6500 },
];

export const initialPurchases = [
  {
    id: 'PUR-1001',
    date: today,
    supplierId: 'S-1',
    supplierName: 'Motul Bangladesh Dealer',
    paymentStatus: 'Partial',
    totalAmount: 16400,
    paidAmount: 10000,
    items: [{ productId: 'P-1', productName: 'Motul 7100', quantity: 20, purchasePrice: 820 }],
  },
];

export const initialDuePayments = [
  { id: 'PAY-1001', saleId: 'INV-1002', customerName: 'Mizan Bike Care', amount: 1500, date: today, note: 'Initial payment' },
];

export const initialUsers = [
  { id: 'U-1', name: 'Admin User', email: 'admin@shop.local', phone: '01711111111', password: 'admin123', role: 'Admin', status: 'Approved' },
  { id: 'U-2', name: 'Sales Counter', email: 'sales@shop.local', phone: '01722222222', password: 'sales123', role: 'Sales User', status: 'Approved' },
  { id: 'U-3', name: 'Store Manager', email: 'store@shop.local', phone: '01733333333', password: 'store123', role: 'Store Manager', status: 'Approved' },
];
