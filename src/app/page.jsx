'use client';
import { useEffect, useMemo, useState } from 'react';


import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  AlertTriangle, Archive, BarChart3, Bike, Boxes, DatabaseBackup, Download,
  FileSpreadsheet, LayoutDashboard, Menu, Moon, PackagePlus, Plus, Printer,
  ReceiptText, Search, ShieldCheck, ShoppingCart, Sun, Truck, Upload, UserRound,
  Users, WalletCards, X
} from 'lucide-react';
import {
  categoryTree, initialCustomers, initialDuePayments, initialProducts,
  initialPurchases, initialSales, initialSuppliers, initialUsers, roles
} from '@/lib/inventory-data';

const today = new Date().toISOString().slice(0, 10);
const money = value => new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 }).format(Number(value) || 0);
const subtotal = items => items.reduce((sum, item) => sum + item.quantity * item.retailPrice, 0);
const saleTotal = sale => {
  const discounted = Math.max(0, subtotal(sale.items) - Number(sale.discount || 0));
  return discounted + discounted * Number(sale.vat || 0) / 100;
};
const salePaid = sale => Number(sale.paidAmount || (sale.paymentStatus === 'Paid' ? saleTotal(sale) : 0));
const saleDue = sale => Math.max(0, saleTotal(sale) - salePaid(sale));
const emptyTrash = { categories: [], subcategories: [], products: [], users: [] };
const demoPassword = email => email === 'admin@shop.local' ? 'admin123' : email === 'sales@shop.local' ? 'sales123' : email === 'store@shop.local' ? 'store123' : 'user123';
const normalizeUser = user => ({
  ...user,
  phone: user.phone || '',
  password: user.password || demoPassword(user.email),
  status: user.status === 'Active' ? 'Approved' : user.status,
});
const canLogin = status => ['Approved', 'Active'].includes(status);

export default function Home() {
  const [role, setRole] = useState('Admin');
  const [view, setView] = useState('Dashboard');
  const [dashboardReset, setDashboardReset] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authMessage, setAuthMessage] = useState('');
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [categories, setCategories] = useState(categoryTree);
  const [products, setProducts] = useState(initialProducts);
  const [sales, setSales] = useState(initialSales);
  const [customers, setCustomers] = useState(initialCustomers);
  const [suppliers, setSuppliers] = useState(initialSuppliers);
  const [purchases, setPurchases] = useState(initialPurchases);
  const [duePayments, setDuePayments] = useState(initialDuePayments);
  const [users, setUsers] = useState(initialUsers);
  const [trash, setTrash] = useState(emptyTrash);
  const [logs, setLogs] = useState(['System started with clean bike-parts inventory data']);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setDark(localStorage.getItem('bikeparts-theme') === 'dark');
    setProducts(JSON.parse(localStorage.getItem('bikeparts-products') || 'null') || initialProducts);
    setSales(JSON.parse(localStorage.getItem('bikeparts-sales') || 'null') || initialSales);
    setCustomers(JSON.parse(localStorage.getItem('bikeparts-customers') || 'null') || initialCustomers);
    setSuppliers(JSON.parse(localStorage.getItem('bikeparts-suppliers') || 'null') || initialSuppliers);
    setPurchases(JSON.parse(localStorage.getItem('bikeparts-purchases') || 'null') || initialPurchases);
    setDuePayments(JSON.parse(localStorage.getItem('bikeparts-due-payments') || 'null') || initialDuePayments);
    const savedUsers = (JSON.parse(localStorage.getItem('bikeparts-users') || 'null') || initialUsers).map(normalizeUser);
    const savedCurrentUser = JSON.parse(localStorage.getItem('bikeparts-current-user') || 'null');
    setUsers(savedUsers);
    if (savedCurrentUser) {
      const freshUser = savedUsers.find(user => user.id === savedCurrentUser.id);
      if (freshUser && canLogin(freshUser.status)) {
        setCurrentUser(freshUser);
        setRole(freshUser.role);
      }
    }
    setTrash(JSON.parse(localStorage.getItem('bikeparts-trash') || 'null') || emptyTrash);
    setCategories(JSON.parse(localStorage.getItem('bikeparts-categories') || 'null') || categoryTree);
    setLogs(JSON.parse(localStorage.getItem('bikeparts-logs') || 'null') || ['System started with clean bike-parts inventory data']);
  }, []);
  useEffect(() => localStorage.setItem('bikeparts-theme', dark ? 'dark' : 'light'), [dark]);
  useEffect(() => localStorage.setItem('bikeparts-products', JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem('bikeparts-sales', JSON.stringify(sales)), [sales]);
  useEffect(() => localStorage.setItem('bikeparts-customers', JSON.stringify(customers)), [customers]);
  useEffect(() => localStorage.setItem('bikeparts-suppliers', JSON.stringify(suppliers)), [suppliers]);
  useEffect(() => localStorage.setItem('bikeparts-purchases', JSON.stringify(purchases)), [purchases]);
  useEffect(() => localStorage.setItem('bikeparts-due-payments', JSON.stringify(duePayments)), [duePayments]);
  useEffect(() => localStorage.setItem('bikeparts-users', JSON.stringify(users)), [users]);
  useEffect(() => localStorage.setItem('bikeparts-trash', JSON.stringify(trash)), [trash]);
  useEffect(() => {
    if (currentUser) localStorage.setItem('bikeparts-current-user', JSON.stringify(currentUser));
    else localStorage.removeItem('bikeparts-current-user');
  }, [currentUser]);
  useEffect(() => localStorage.setItem('bikeparts-categories', JSON.stringify(categories)), [categories]);
  useEffect(() => localStorage.setItem('bikeparts-logs', JSON.stringify(logs)), [logs]);
  useEffect(() => { if (!roles[role].includes(view)) setView('Dashboard'); }, [role, view]);

  const flash = message => {
    setToast(message);
    clearTimeout(window.bikePartsToast);
    window.bikePartsToast = setTimeout(() => setToast(''), 2400);
  };
  const addLog = message => setLogs(previous => [`${new Date().toLocaleString('en-BD')}: ${message}`, ...previous].slice(0, 16));
  const actor = currentUser?.name || role;

  const updateCurrentUserProfile = updates => {
    setCurrentUser(previous => {
      if (!previous) return previous;
      const next = { ...previous, ...updates };
      setUsers(list => list.map(user => user.id === previous.id ? { ...user, ...updates } : user));
      return next;
    });
  };



  const printInvoice = sale => {
    const invoiceDate = sale.date || today;
    const invoiceHtml = `<!doctype html><html><head><meta charset="utf-8"/><title>${sale.id}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}h1{margin:0 0 8px}.meta{display:grid;gap:4px;color:#555;margin-bottom:16px}.totals{margin-top:16px;display:grid;gap:8px}.strong{font-weight:700}</style></head><body><h1>Invoice ${sale.id}</h1><div class="meta"><div><b>Company:</b> Bike Parts Inventory</div><div><b>Customer:</b> ${sale.customerName}</div><div><b>Phone:</b> ${sale.phone || 'N/A'}</div><div><b>Date:</b> ${invoiceDate}</div></div><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${sale.items.map(item => `<tr><td>${item.productName}</td><td>${item.quantity}</td><td>${money(item.retailPrice)}</td><td>${money(item.retailPrice * item.quantity)}</td></tr>`).join('')}</tbody></table><div class="totals"><div>Subtotal: ${money(subtotal(sale.items))}</div><div>Discount: ${money(sale.discount || 0)}</div><div>VAT: ${sale.vat || 0}%</div><div class="strong">Total: ${money(saleTotal(sale))}</div></div></body></html>`;
    const popup = window.open('', '_blank', 'width=900,height=700');
    if (popup) {
      popup.document.write(invoiceHtml);
      popup.document.close();
      popup.focus();
      popup.print();
    }
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    pdf.setFontSize(18);
    pdf.text(`Invoice ${sale.id}`, 40, 40);
    pdf.setFontSize(10);
    pdf.text(`Company: Bike Parts Inventory`, 40, 70);
    pdf.text(`Customer: ${sale.customerName}`, 40, 86);
    pdf.text(`Date: ${invoiceDate}`, 40, 102);
    let y = 132;
    sale.items.forEach(item => {
      pdf.text(`${item.productName}`, 40, y);
      pdf.text(String(item.quantity), 220, y);
      pdf.text(money(item.retailPrice), 300, y);
      pdf.text(money(item.retailPrice * item.quantity), 420, y);
      y += 18;
    });
    pdf.text(`Subtotal: ${money(subtotal(sale.items))}`, 40, y + 24);
    pdf.text(`Discount: ${money(sale.discount || 0)}`, 40, y + 40);
    pdf.text(`VAT: ${sale.vat || 0}%`, 40, y + 56);
    pdf.setFontSize(12);
    pdf.text(`Total: ${money(saleTotal(sale))}`, 40, y + 76);
    pdf.save(`${sale.id}.pdf`);
  };

  const resetDashboardStats = () => {
    setDashboardReset(true);
    addLog('Dashboard statistics reset by Admin');
    flash('Dashboard statistics reset');
  };

  const signUp = form => {
    if (users.some(user => user.email.toLowerCase() === form.email.toLowerCase())) {
      setAuthMessage('This email is already registered.');
      return;
    }
    const pendingUser = { ...form, id: `U-${Date.now()}`, role: 'Sales User', status: 'Pending Approval' };
    setUsers(previous => [pendingUser, ...previous]);
    addLog(`Sign up submitted for approval: ${pendingUser.name}`);
    setAuthMessage('Registration submitted. Please wait for Admin approval.');
  };

  const login = ({ email, password }) => {
    const user = users.map(normalizeUser).find(item => item.email.toLowerCase() === email.toLowerCase() && item.password === password);
    if (!user) {
      setAuthMessage('Invalid email or password.');
      return;
    }
    if (user.status === 'Pending Approval') {
      setAuthMessage('Your account is pending Admin approval.');
      return;
    }
    if (user.status === 'Rejected') {
      setAuthMessage('Your account request was rejected by Admin.');
      return;
    }
    if (user.status === 'Deactivated') {
      setAuthMessage('Your account is deactivated. Contact Admin.');
      return;
    }
    setCurrentUser(user);
    setRole(user.role);
    setView('Dashboard');
    setAuthMessage('');
    addLog(`${user.name} logged in`);
  };

  const logout = () => {
    addLog(`${actor} logged out`);
    setCurrentUser(null);
    setView('Dashboard');
  };

  const metrics = useMemo(() => {
    const roleSales = role === 'Sales User' ? sales.filter(sale => sale.createdBy === 'Sales User') : sales;
    const totalSales = roleSales.reduce((sum, sale) => sum + saleTotal(sale), 0);
    const totalStockValue = products.reduce((sum, product) => sum + product.purchasePrice * product.stockQuantity, 0);
    const profit = roleSales.reduce((sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + (item.retailPrice - item.purchasePrice) * item.quantity, 0), 0);
    const dueAmount = roleSales.reduce((sum, sale) => sum + saleDue(sale), 0);
    const monthlySales = roleSales.reduce((sum, sale) => sale.date?.slice(0, 7) === today.slice(0, 7) ? sum + saleTotal(sale) : sum, 0);
    const purchaseTotal = purchases.reduce((sum, purchase) => sum + Number(purchase.totalAmount || 0), 0);
    const supplierDue = suppliers.reduce((sum, supplier) => sum + Number(supplier.dueAmount || 0), 0);
    const soldProducts = roleSales.reduce((sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + Number(item.quantity || 0), 0), 0);
    const remainingStock = products.reduce((sum, product) => sum + Number(product.stockQuantity || 0), 0);
    const notifications = [
      ...products.filter(product => product.stockQuantity <= product.minimumStockAlert).map(product => `Low stock: ${product.productName}`),
      ...sales.filter(sale => saleDue(sale) > 0 && sale.dueCollectionDate && sale.dueCollectionDate <= today).map(sale => `Due reminder: ${sale.customerName} / ${money(saleDue(sale))}`),
    ].slice(0, 8);
    return {
      totalProducts: products.length,
      totalSales,
      monthlySales,
      totalStockValue,
      todaysSales: roleSales.filter(sale => sale.date === today).reduce((sum, sale) => sum + saleTotal(sale), 0),
      dueAmount,
      profit,
      purchaseTotal,
      supplierDue,
      soldProducts,
      remainingStock,
      lowStockProducts: products.filter(product => product.stockQuantity <= product.minimumStockAlert),
      recentSales: roleSales.slice(0, 5),
      recentPayments: duePayments.slice(0, 5),
      notifications,
    };
  }, [products, sales, purchases, suppliers, duePayments, role]);

  const visibleMetrics = dashboardReset ? {
    ...metrics,
    totalProducts: 0,
    totalSales: 0,
    monthlySales: 0,
    totalStockValue: 0,
    todaysSales: 0,
    dueAmount: 0,
    profit: 0,
    purchaseTotal: 0,
    supplierDue: 0,
    soldProducts: 0,
    remainingStock: 0,
    lowStockProducts: [],
    recentSales: [],
    recentPayments: [],
    notifications: [],
  } : metrics;

  const filteredProducts = useMemo(() => products.filter(product => {
    const content = Object.values(product).join(' ').toLowerCase();
    return content.includes(query.toLowerCase()) && (category === 'All' || product.category === category);
  }), [products, query, category]);

  const addCategory = (name, subcategory) => {
    if (!name.trim()) return;
    setCategories(previous => ({ ...previous, [name.trim()]: subcategory ? [subcategory.trim()] : [] }));
    addLog(`Category added: ${name}`);
    flash('Category added');
  };

  const addSubcategory = (name, subcategory) => {
    if (!categories[name] || !subcategory.trim()) return;
    setCategories(previous => ({ ...previous, [name]: [...new Set([...previous[name], subcategory.trim()])] }));
    addLog(`Subcategory added: ${subcategory}`);
    flash('Subcategory added');
  };

  const deleteCategory = name => {
    const deletedItem = { id: `TC-${Date.now()}`, name, subcategories: categories[name] || [], deletedAt: today, deletedBy: actor };
    setTrash(previous => ({ ...previous, categories: [deletedItem, ...previous.categories] }));
    setCategories(previous => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
    addLog(`Category moved to Trash Bin: ${name} by ${actor}`);
    flash('Category moved to Trash Bin');
  };

  const deleteSubcategory = (name, subcategory) => {
    const deletedItem = { id: `TS-${Date.now()}`, categoryName: name, name: subcategory, deletedAt: today, deletedBy: actor };
    setTrash(previous => ({ ...previous, subcategories: [deletedItem, ...previous.subcategories] }));
    setCategories(previous => ({ ...previous, [name]: previous[name].filter(item => item !== subcategory) }));
    addLog(`Subcategory moved to Trash Bin: ${subcategory} by ${actor}`);
    flash('Subcategory moved to Trash Bin');
  };

  const createProduct = form => {
    const purchasePrice = Number(form.purchasePrice);
    const retailPrice = Number(form.retailPrice);
    if (form.category && form.subcategory && !(categories[form.category] || []).includes(form.subcategory)) {
      setCategories(previous => ({ ...previous, [form.category]: [...(previous[form.category] || []), form.subcategory] }));
    }
    const product = {
      ...form,
      id: `P-${Date.now()}`,
      purchasePrice,
      wholesalePrice: Number(form.wholesalePrice),
      retailPrice,
      stockQuantity: Number(form.stockQuantity),
      minimumStockAlert: Number(form.minimumStockAlert),
      profitPercentage: Math.round(((retailPrice - purchasePrice) / purchasePrice) * 100),
      sku: form.sku || `BP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      image: form.image || 'https://images.unsplash.com/photo-1558981359-219d6364c9c8?auto=format&fit=crop&w=900&q=80',
      manufacturingDate: form.manufacturingDate || '',
      expiryDate: form.expiryDate || '',
      purchaseDate: form.purchaseDate || today,
      supplierName: form.supplierName || 'Walk-in supplier',
      description: form.description || '',
      lastUpdated: today,
      stockHistory: [{ date: today, type: 'Stock In', quantity: Number(form.stockQuantity), note: 'Product entry opening stock' }],
      purchaseHistory: [{ date: form.purchaseDate || today, supplierName: form.supplierName || 'Walk-in supplier', quantity: Number(form.stockQuantity), purchasePrice }],
      salesHistory: [],
      priceHistory: [{ date: today, purchasePrice, wholesalePrice: Number(form.wholesalePrice), retailPrice, note: 'Product entry price' }],
    };
    setProducts(previous => [product, ...previous]);
    addLog(`Product added: ${product.productName}`);
    flash('Product added');
  };

  const deleteProduct = id => {
    const target = products.find(product => product.id === id);
    if (!target) return;
    setTrash(previous => ({ ...previous, products: [{ ...target, trashId: `TP-${Date.now()}`, deletedAt: today, deletedBy: actor }, ...previous.products] }));
    setProducts(previous => previous.filter(product => product.id !== id));
    addLog(`Product moved to Trash Bin: ${target.productName} by ${actor}`);
    flash('Product moved to Trash Bin');
  };

  const updateStock = (id, quantity, type) => {
    const product = products.find(item => item.id === id);
    setProducts(previous => previous.map(item => item.id === id ? {
      ...item,
      stockQuantity: Math.max(0, item.stockQuantity + quantity),
      lastUpdated: today,
      stockHistory: [{ date: today, type, quantity: Math.abs(quantity), note: quantity >= 0 ? 'Manual stock in' : 'Manual stock out' }, ...(item.stockHistory || [])],
    } : item));
    addLog(`${type}: ${Math.abs(quantity)} unit(s) for ${product?.productName}`);
    flash('Stock updated');
  };

  const createSale = sale => {
    const savedSale = { ...sale, id: `INV-${1000 + sales.length + 1}`, date: today, createdBy: role };
    setProducts(previous => previous.map(product => {
      const sold = sale.items.find(item => item.productId === product.id);
      return sold ? {
        ...product,
        stockQuantity: Math.max(0, product.stockQuantity - sold.quantity),
        lastUpdated: today,
        stockHistory: [{ date: today, type: 'Stock Out', quantity: sold.quantity, note: `Invoice sale to ${sale.customerName}` }, ...(product.stockHistory || [])],
        salesHistory: [{ date: today, invoice: savedSale.id, customerName: sale.customerName, quantity: sold.quantity, retailPrice: sold.retailPrice }, ...(product.salesHistory || [])],
      } : product;
    }));
    setSales(previous => [savedSale, ...previous]);
    if (sale.phone && !customers.some(customer => customer.phone === sale.phone)) {
      setCustomers(previous => [{ id: `C-${Date.now()}`, name: sale.customerName, phone: sale.phone, address: sale.address }, ...previous]);
    }
    if (salePaid(savedSale) > 0) {
      setDuePayments(previous => [{ id: `PAY-${Date.now()}`, saleId: savedSale.id, customerName: savedSale.customerName, amount: salePaid(savedSale), date: today, note: 'Invoice payment' }, ...previous]);
    }
    addLog(`Invoice created for ${sale.customerName}`);
    flash('Invoice created and stock decreased');
    return savedSale;
  };

  const collectDue = (saleId, amount, note = 'Due collection') => {
    const sale = sales.find(item => item.id === saleId);
    if (!sale || amount <= 0) return;
    const applied = Math.min(Number(amount), saleDue(sale));
    setSales(previous => previous.map(item => item.id === saleId ? { ...item, paidAmount: salePaid(item) + applied, paymentStatus: saleDue({ ...item, paidAmount: salePaid(item) + applied }) <= 0 ? 'Paid' : 'Partial' } : item));
    setDuePayments(previous => [{ id: `PAY-${Date.now()}`, saleId, customerName: sale.customerName, amount: applied, date: today, note }, ...previous]);
    addLog(`Due collected from ${sale.customerName}: ${money(applied)}`);
    flash('Due payment recorded');
  };

  const createSupplier = supplier => {
    setSuppliers(previous => [{ ...supplier, id: `S-${Date.now()}`, dueAmount: Number(supplier.dueAmount || 0) }, ...previous]);
    addLog(`Supplier added: ${supplier.name}`);
    flash('Supplier added');
  };

  const createPurchase = purchase => {
    const savedPurchase = { ...purchase, id: `PUR-${1000 + purchases.length + 1}`, date: today };
    setProducts(previous => previous.map(product => {
      const purchased = purchase.items.find(item => item.productId === product.id);
      return purchased ? {
        ...product,
        stockQuantity: product.stockQuantity + purchased.quantity,
        purchasePrice: purchased.purchasePrice,
        supplierName: purchase.supplierName,
        purchaseDate: today,
        lastUpdated: today,
        stockHistory: [{ date: today, type: 'Stock In', quantity: purchased.quantity, note: `Purchase ${savedPurchase.id}` }, ...(product.stockHistory || [])],
        purchaseHistory: [{ date: today, purchaseId: savedPurchase.id, supplierName: purchase.supplierName, quantity: purchased.quantity, purchasePrice: purchased.purchasePrice }, ...(product.purchaseHistory || [])],
        priceHistory: purchased.purchasePrice !== product.purchasePrice ? [{ date: today, purchasePrice: purchased.purchasePrice, wholesalePrice: product.wholesalePrice, retailPrice: product.retailPrice, note: `Purchase ${savedPurchase.id}` }, ...(product.priceHistory || [])] : (product.priceHistory || []),
      } : product;
    }));
    setPurchases(previous => [savedPurchase, ...previous]);
    addLog(`Purchase invoice added from ${purchase.supplierName}`);
    flash('Purchase saved and stock increased');
  };

  const addUser = user => {
    setUsers(previous => [{ ...user, id: `U-${Date.now()}`, status: 'Approved', phone: user.phone || '', password: user.password || 'user123' }, ...previous]);
    addLog(`User added by Admin: ${user.name}`);
    flash('User added');
  };

  const removeUser = id => {
    const target = users.find(user => user.id === id);
    if (!target) return;
    setTrash(previous => ({ ...previous, users: [{ ...target, trashId: `TU-${Date.now()}`, deletedAt: today, deletedBy: actor }, ...previous.users] }));
    setUsers(previous => previous.filter(user => user.id !== id));
    addLog(`User moved to Trash Bin and role access revoked: ${target.name} by ${actor}`);
    flash('User moved to Trash Bin');
  };

  const changeUserRole = (id, nextRole) => {
    const target = users.find(user => user.id === id);
    setUsers(previous => previous.map(user => user.id === id ? { ...user, role: nextRole } : user));
    if (currentUser?.id === id) {
      setCurrentUser(previous => previous ? { ...previous, role: nextRole } : previous);
      setRole(nextRole);
    }
    addLog(`User role changed: ${target?.name || id} to ${nextRole} by ${actor}`);
    flash('Role updated');
  };

  const updateUserStatus = (id, status) => {
    const target = users.find(user => user.id === id);
    setUsers(previous => previous.map(user => user.id === id ? { ...user, status } : user));
    if (currentUser?.id === id && !canLogin(status)) setCurrentUser(null);
    addLog(`User ${status.toLowerCase()}: ${target?.name || id} by ${actor}`);
    flash(`User ${status.toLowerCase()}`);
  };

  const restoreTrash = (type, id) => {
    const item = trash[type].find(entry => (entry.trashId || entry.id) === id);
    if (!item) return;
    if (type === 'categories') {
      setCategories(previous => ({ ...previous, [item.name]: item.subcategories || [] }));
    }
    if (type === 'subcategories') {
      setCategories(previous => ({ ...previous, [item.categoryName]: [...new Set([...(previous[item.categoryName] || []), item.name])] }));
    }
    if (type === 'products') {
      const { trashId, deletedAt, deletedBy, ...product } = item;
      setProducts(previous => [product, ...previous]);
    }
    if (type === 'users') {
      const { trashId, deletedAt, deletedBy, ...user } = item;
      setUsers(previous => [user, ...previous]);
    }
    setTrash(previous => ({ ...previous, [type]: previous[type].filter(entry => (entry.trashId || entry.id) !== id) }));
    addLog(`Trash item restored from ${type}: ${item.name || item.productName} by ${actor}`);
    flash('Item restored');
  };

  const permanentDeleteTrash = (type, id) => {
    const item = trash[type].find(entry => (entry.trashId || entry.id) === id);
    setTrash(previous => ({ ...previous, [type]: previous[type].filter(entry => (entry.trashId || entry.id) !== id) }));
    addLog(`Trash item permanently deleted from ${type}: ${item?.name || item?.productName || id} by ${actor}`);
    flash('Item permanently deleted');
  };

  if (!currentUser) {
    return <AuthScreen dark={dark} setDark={setDark} login={login} signUp={signUp} message={authMessage} />;
  }


  return (
    <main className={dark ? 'shell dark' : 'shell'}>
      <header className="topbar">
        <button className="icon mobile" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={20} /></button>
        <button className="brand" onClick={() => setView('Dashboard')}><span><Bike size={21} /></span><b>Bike Parts Inventory</b></button>
        <div className="active-section"><span>{view}</span></div>
        <div className="actions">
          <span className="role-pill">{currentUser.name} / {role}</span>
          <button className="icon" onClick={() => setDark(!dark)} aria-label="Toggle dark mode">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="secondary logout" onClick={logout}>Logout</button>
        </div>
      </header>
      {menu && <button className="scrim" onClick={() => setMenu(false)} aria-label="Close navigation" />}
      <aside className={menu ? 'nav open' : 'nav'} aria-label="Main navigation">
        <div className="nav-head">
          <div><span>Menu</span><b>{role}</b></div>
          <button className="icon close" onClick={() => setMenu(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        {roles[role].map(item => <button key={item} className={view === item ? 'active' : ''} onClick={() => { setView(item); setMenu(false); }}>{item}</button>)}
      </aside>

      {view === 'Dashboard' && <Dashboard role={role} metrics={visibleMetrics} logs={logs} setView={setView} users={users} updateUserStatus={updateUserStatus} resetDashboardStats={resetDashboardStats} dashboardReset={dashboardReset} />}
      {view === 'Categories' && <Categories role={role} categories={categories} addCategory={addCategory} addSubcategory={addSubcategory} deleteCategory={deleteCategory} deleteSubcategory={deleteSubcategory} />}
      {view === 'Products' && <Products role={role} products={filteredProducts} categories={categories} suppliers={suppliers} query={query} setQuery={setQuery} category={category} setCategory={setCategory} createProduct={createProduct} deleteProduct={deleteProduct} />}
      {view === 'Inventory' && <Inventory products={products} updateStock={updateStock} />}
      {view === 'Purchases' && <Purchases products={products} suppliers={suppliers} purchases={purchases} createPurchase={createPurchase} />}
      {view === 'Suppliers' && <Suppliers suppliers={suppliers} purchases={purchases} createSupplier={createSupplier} />}
      {view === 'Sales' && <Sales products={products} sales={sales} customers={customers} createSale={createSale} printInvoice={printInvoice} />}
      {view === 'Customers' && <Customers customers={customers} sales={sales} />}
      {view === 'Dues' && <Dues sales={sales} duePayments={duePayments} collectDue={collectDue} />}
      {view === 'Reports' && <Reports products={products} sales={sales} purchases={purchases} duePayments={duePayments} metrics={metrics} />}
      {view === 'Excel' && <Excel products={products} categories={categories} setProducts={setProducts} setCategories={setCategories} addLog={addLog} flash={flash} />}
      {view === 'Users' && <UsersView users={users} addUser={addUser} removeUser={removeUser} changeUserRole={changeUserRole} updateUserStatus={updateUserStatus} />}
      {view === 'Trash Bin' && <TrashBin trash={trash} restoreTrash={restoreTrash} permanentDeleteTrash={permanentDeleteTrash} />}
      {view === 'Backup' && <Backup products={products} sales={sales} customers={customers} suppliers={suppliers} purchases={purchases} duePayments={duePayments} users={users} trash={trash} logs={logs} setProducts={setProducts} setSales={setSales} setCustomers={setCustomers} setSuppliers={setSuppliers} setPurchases={setPurchases} setDuePayments={setDuePayments} setUsers={setUsers} setTrash={setTrash} setLogs={setLogs} flash={flash} />}
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}

function AuthScreen({ dark, setDark, login, signUp, message }) {

  const [mode, setMode] = useState('login');
  const submit = event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    if (mode === 'login') login(form);
    else signUp(form);
    if (mode === 'signup') event.currentTarget.reset();
  };
  return <main className={dark ? 'shell dark' : 'shell'}>
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-head">
          <span><Bike size={24} /></span>
          <button className="icon" onClick={() => setDark(!dark)} aria-label="Toggle dark mode">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        </div>
        <p>Bike Parts Inventory</p>
        <h1>{mode === 'login' ? 'Login to your approved account.' : 'Create an account for Admin approval.'}</h1>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'signup' && <input name="name" required placeholder="Full name" />}
          <input name="email" required type="email" placeholder="Email address" />
          {mode === 'signup' && <input name="phone" required placeholder="Phone number" />}
          <input name="password" required type="password" placeholder="Password" />
          <button className="primary wide">{mode === 'login' ? 'Login' : 'Sign Up'}</button>
        </form>
        {message && <div className="auth-message">{message}</div>}


        <div className="demo-logins">
          <b>Demo logins</b>
          <span>admin@shop.local / admin123</span>
          <span>sales@shop.local / sales123</span>
          <span>store@shop.local / store123</span>
        </div>
        <button className="secondary wide" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Create new account' : 'Back to login'}</button>
      </div>
    </section>
  </main>;
}

function Dashboard({ role, metrics, logs, setView, users, updateUserStatus, resetDashboardStats, dashboardReset }) {
  const metricItems = role === 'Sales User'
    ? [
      [ShoppingCart, 'Total Sales', money(metrics.totalSales)],
      [Boxes, 'Sold Products', metrics.soldProducts],
      [BarChart3, 'Revenue', money(metrics.totalSales)],
      [Archive, 'Remaining Stock', metrics.remainingStock],
    ]
    : role === 'Store Manager'
      ? [
        [Boxes, 'Total Products', metrics.totalProducts],
        [Archive, 'Remaining Stock', metrics.remainingStock],
        [Archive, 'Stock Value', money(metrics.totalStockValue)],
        [AlertTriangle, 'Low Stock', metrics.lowStockProducts.length],
        [Truck, 'Purchase Total', money(metrics.purchaseTotal)],
      ]
      : [
        [Boxes, 'Total Products', metrics.totalProducts],
        [ShoppingCart, 'Total Sales', money(metrics.totalSales)],
        [Boxes, 'Sold Products', metrics.soldProducts],
        [BarChart3, 'Revenue', money(metrics.totalSales)],
        [Archive, 'Remaining Stock', metrics.remainingStock],
        [Archive, 'Total Stock Value', money(metrics.totalStockValue)],
        [LayoutDashboard, "Today's Sales", money(metrics.todaysSales)],
        [WalletCards, 'Due Amount', money(metrics.dueAmount)],
        [Truck, 'Purchase Total', money(metrics.purchaseTotal)],
        [ShieldCheck, 'Supplier Due', money(metrics.supplierDue)],
      ];
  return <section className="page">
    <div className="hero">
      <p>Inventory and sales management</p>
      <h1>Manage motorcycle spare parts, stock, pricing, invoices and reports.</h1>
      <div><button className="primary" onClick={() => setView('Sales')}><ReceiptText size={18} />Create Invoice</button><button className="secondary" onClick={() => setView('Products')}><PackagePlus size={18} />Add Product</button>{role === 'Admin' && <button className="secondary" onClick={resetDashboardStats}>Reset Dashboard</button>}</div>
    </div>
    {dashboardReset && <div className="auth-message">Dashboard statistics are currently reset. Historical records remain intact.</div>}
    <div className="metrics">
      {metricItems.map(([Icon, label, value]) => <Metric key={label} icon={Icon} label={label} value={value} />)}
    </div>
    <div className="split">
      {role !== 'Sales User' && <Panel title="Low Stock Products" icon={AlertTriangle}><List items={metrics.lowStockProducts.map(product => [product.productName, `${product.stockQuantity} left, alert at ${product.minimumStockAlert}`])} empty="No low stock products." /></Panel>}
      <Panel title={role === 'Sales User' ? 'My Sales History' : 'Recent Sales'} icon={ReceiptText}><List items={metrics.recentSales.map(sale => [sale.id, `${sale.customerName} - ${money(saleTotal(sale))} - ${sale.paymentStatus}`])} /></Panel>
    </div>
    {role === 'Admin' && <Panel title="User Approval" icon={Users}>
      <Table heads={['Name', 'Email', 'Phone', 'Role', 'Actions']} rows={users.filter(user => user.status === 'Pending Approval').map(user => [
        user.name,
        user.email,
        user.phone || 'N/A',
        user.role,
        <div className="inline-actions"><button onClick={() => updateUserStatus(user.id, 'Approved')}>Approve</button><button onClick={() => updateUserStatus(user.id, 'Rejected')}>Reject</button></div>,
      ])} empty="No pending user approvals." />
    </Panel>}
    <div className="split">
      <Panel title="Recent Payments" icon={WalletCards}><List items={metrics.recentPayments.map(payment => [payment.customerName, `${money(payment.amount)} - ${payment.date}`])} empty="No payment history yet." /></Panel>
      <Panel title="Notifications" icon={AlertTriangle}><List items={metrics.notifications.map((message, index) => [`Alert ${index + 1}`, message])} empty="No reminders right now." /></Panel>
    </div>
    <Panel title="Activity Logs" icon={ShieldCheck}><List items={logs.map((log, index) => [`#${index + 1}`, log])} /></Panel>
  </section>;
}

function Categories({ role, categories, addCategory, addSubcategory, deleteCategory, deleteSubcategory }) {
  const canDelete = role === 'Admin';
  const [categoryName, setCategoryName] = useState('');
  const [subcategoryName, setSubcategoryName] = useState('');
  const [selected, setSelected] = useState(Object.keys(categories)[0] || '');
  const [open, setOpen] = useState(() => Object.keys(categories).slice(0, 3));
  const toggle = name => setOpen(previous => previous.includes(name) ? previous.filter(item => item !== name) : [...previous, name]);
  return <section className="page">
    <PageHead eyebrow="Category management" title="Add categories, subcategories and bulk category groups." />
    <div className="form-grid compact-form">
      <input value={categoryName} onChange={event => setCategoryName(event.target.value)} placeholder="New category name" />
      <input value={subcategoryName} onChange={event => setSubcategoryName(event.target.value)} placeholder="Optional first subcategory" />
      <button className="primary" onClick={() => { addCategory(categoryName, subcategoryName); setCategoryName(''); setSubcategoryName(''); }}>Add Category</button>
      <select value={selected} onChange={event => setSelected(event.target.value)}>{Object.keys(categories).map(item => <option key={item}>{item}</option>)}</select>
      <input value={subcategoryName} onChange={event => setSubcategoryName(event.target.value)} placeholder="New subcategory" />
      <button className="secondary" onClick={() => { addSubcategory(selected, subcategoryName); setSubcategoryName(''); }}>Add Subcategory</button>
    </div>
    <div className="category-tree">
      {Object.entries(categories).map(([name, children]) => {
        const expanded = open.includes(name);
        return <article className="category-node" key={name}>
          <button className="category-toggle" onClick={() => toggle(name)} aria-expanded={expanded}>
            <span>{expanded ? '-' : '+'}</span>
            <b>{name}</b>
            <small>{children.length} subcategories</small>
          </button>
          {expanded && <div className="subcategory-list">
            {children.length ? children.map(child => <button key={child} type="button">{child}{canDelete && <i onClick={event => { event.stopPropagation(); deleteSubcategory(name, child); }}>Delete</i>}</button>) : <p className="empty">No subcategories yet.</p>}
            {canDelete && <button className="danger-chip" type="button" onClick={() => deleteCategory(name)}>Delete category</button>}
          </div>}
        </article>;
      })}
    </div>
  </section>;
}

function Products({ role, products, categories, suppliers, query, setQuery, category, setCategory, createProduct, deleteProduct }) {
  const [open, setOpen] = useState(false);
  const canManageProducts = role !== 'Sales User';
  return <section className="page">
    <PageHead eyebrow="Product management" title="Category to variant product structure." />
    <div className="filters product-toolbar"><label><Search size={18} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search product, SKU, barcode or brand" /></label><select value={category} onChange={event => setCategory(event.target.value)}><option>All</option>{Object.keys(categories).map(item => <option key={item}>{item}</option>)}</select>{canManageProducts && <button className="primary" onClick={() => setOpen(!open)}><Plus size={18} />{open ? 'Hide Form' : 'Add Product'}</button>}</div>
    <div className={open ? 'form-collapsible open' : 'form-collapsible'}>
      <ProductForm categories={categories} suppliers={suppliers} createProduct={createProduct} />
    </div>
    <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} role={role} deleteProduct={deleteProduct} />)}</div>
  </section>;
}

function ProductForm({ categories, suppliers, createProduct }) {
  const [category, setCategory] = useState('Engine Oil');
  const [customCategory, setCustomCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [customSubcategory, setCustomSubcategory] = useState('');
  const subcategories = categories[category] || [];
  useEffect(() => {
    setSubcategory((categories[category] || [])[0] || '__new');
    setCustomSubcategory('');
  }, [category, categories]);
  const submit = event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createProduct({
      ...form,
      category: category === '__new' ? customCategory : form.category,
      subcategory: subcategory === '__new' ? customSubcategory : subcategory,
    });
    event.currentTarget.reset();
    setCustomCategory('');
    setCustomSubcategory('');
  };
  return <form className="form-grid product-add-form" onSubmit={submit}>
    <select name="category" value={category} onChange={event => setCategory(event.target.value)}>{Object.keys(categories).map(item => <option key={item}>{item}</option>)}<option value="__new">+ New category</option></select>
    {category === '__new' && <input value={customCategory} onChange={event => setCustomCategory(event.target.value)} required placeholder="New category" />}
    {category !== '__new' && subcategories.length ? <select name="subcategory" value={subcategory} onChange={event => setSubcategory(event.target.value)}>{subcategories.map(item => <option key={item}>{item}</option>)}<option value="__new">+ New subcategory</option></select> : null}
    {(category === '__new' || !subcategories.length || subcategory === '__new') && <input value={customSubcategory} onChange={event => setCustomSubcategory(event.target.value)} required placeholder="Create subcategory" />}
    <input name="brand" required placeholder="Brand" />
    <input name="productName" required placeholder="Product name" />
    <input name="model" required placeholder="Model" />
    <input name="variant" required placeholder="Variant" />
    <input name="sku" placeholder="SKU" />
    <input name="barcode" required placeholder="Barcode" />
    <input name="purchasePrice" required type="number" min="1" placeholder="Purchase price" />
    <input name="wholesalePrice" required type="number" min="1" placeholder="Wholesale price" />
    <input name="retailPrice" required type="number" min="1" placeholder="Retail price" />
    <input name="stockQuantity" required type="number" min="0" placeholder="Stock quantity" />
    <input name="minimumStockAlert" required type="number" min="0" placeholder="Minimum stock alert" />
    <input name="purchaseDate" type="date" defaultValue={today} title="Purchase date" />
    <input name="image" placeholder="Product image URL" />
    <datalist id="supplier-options">{suppliers.map(supplier => <option key={supplier.id} value={supplier.name} />)}</datalist>
    <button className="primary wide">Save Product</button>
  </form>;
}

function ProductCard({ product, role, deleteProduct }) {
  const canSeeManagementData = role !== 'Sales User';
  return <article className={product.stockQuantity <= product.minimumStockAlert ? 'product-card warning' : 'product-card'}>
    <img src={product.image} alt={product.productName} />
    <div>
      <div className="tags"><span>{product.category}</span><span>{product.subcategory}</span></div>
      <h3>{product.productName}</h3>
      <p>{product.brand} / {product.model} / {product.variant}</p>
      <strong>{money(product.retailPrice)}</strong>
      <dl><div><dt>SKU</dt><dd>{product.sku}</dd></div><div><dt>Barcode</dt><dd>{product.barcode}</dd></div><div><dt>Stock</dt><dd>{product.stockQuantity}</dd></div>{canSeeManagementData && <div><dt>Profit</dt><dd>{product.profitPercentage}%</dd></div>}<div><dt>Alert</dt><dd>{product.minimumStockAlert}</dd></div>{canSeeManagementData && <div><dt>Purchase</dt><dd>{money(product.purchasePrice)}</dd></div>}</dl>
      {canSeeManagementData && <button className="danger-button product-delete" onClick={() => deleteProduct(product.id)}>Delete Product</button>}
      {canSeeManagementData && <details className="product-details">
        <summary>Details & history</summary>
        <div className="detail-block"><b>Dates</b><span>MFG: {product.manufacturingDate || 'N/A'} / Exp: {product.expiryDate || 'N/A'} / Purchase: {product.purchaseDate || 'N/A'}</span></div>
        <div className="detail-block"><b>Supplier</b><span>{product.supplierName || 'N/A'}</span></div>
        <div className="detail-block"><b>Description</b><span>{product.description || 'No description added.'}</span></div>
        <HistoryList title="Stock in/out history" items={product.stockHistory} />
        <HistoryList title="Purchase history" items={product.purchaseHistory} />
        <HistoryList title="Sales history" items={product.salesHistory} />
        <HistoryList title="Price history" items={product.priceHistory} />
      </details>}
    </div>
  </article>;
}

function HistoryList({ title, items = [] }) {
  return <div className="history-list"><b>{title}</b>{items.length ? items.slice(0, 4).map((item, index) => <span key={index}>{item.date}: {item.type || item.invoice || item.purchaseId || item.note || 'Entry'} {item.quantity ? ` / Qty ${item.quantity}` : ''} {item.retailPrice ? ` / ${money(item.retailPrice)}` : item.purchasePrice ? ` / ${money(item.purchasePrice)}` : ''}</span>) : <span>No history yet.</span>}</div>;
}

function Inventory({ products, updateStock }) {
  return <section className="page">
    <PageHead eyebrow="Inventory management" title="Add stock, stock out, transfer and expiry tracking." />
    <Table heads={['Product', 'Category', 'Stock', 'Minimum Alert', 'Expiry', 'Actions']} rows={products.map(product => [<Name product={product} />, product.category, product.stockQuantity, product.minimumStockAlert, product.expiryDate || 'N/A', <StockActions key={product.id} product={product} updateStock={updateStock} />])} />
  </section>;
}

function StockActions({ product, updateStock }) {
  const [quantity, setQuantity] = useState(1);
  return <div className="inline-actions"><input type="number" min="1" value={quantity} onChange={event => setQuantity(Number(event.target.value))} /><button onClick={() => updateStock(product.id, quantity, 'Add Stock')}>Add</button><button onClick={() => updateStock(product.id, -quantity, 'Stock Out')}>Out</button></div>;
}

function Sales({ products, sales, customers, createSale, printInvoice }) {
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paidAmount, setPaidAmount] = useState(0);
  const [dueAmount, setDueAmount] = useState(0);
  const [dueCollectionDate, setDueCollectionDate] = useState(today);
  const [discount, setDiscount] = useState(0);
  const [vat, setVat] = useState(5);
  const [items, setItems] = useState([]);
  const [lastInvoice, setLastInvoice] = useState(null);
  const chooseCustomer = phoneNumber => {
    const customer = customers.find(item => item.phone === phoneNumber);
    if (!customer) return;
    setCustomerName(customer.name);
    setPhone(customer.phone);
    setAddress(customer.address);
  };
  const addItem = id => {
    const product = products.find(item => item.id === id);
    if (!product) return;
    setItems(previous => previous.some(item => item.productId === id) ? previous.map(item => item.productId === id ? { ...item, quantity: Math.min(product.stockQuantity, item.quantity + 1) } : item) : [...previous, { productId: product.id, productName: product.productName, sku: product.sku, quantity: 1, purchasePrice: product.purchasePrice, retailPrice: product.retailPrice }]);
  };
  const updateQty = (id, quantity) => {
    const product = products.find(item => item.id === id);
    setItems(previous => previous.map(item => item.productId === id ? { ...item, quantity: Math.max(1, Math.min(product.stockQuantity, quantity)) } : item));
  };
  const sale = { customerName, phone, address, paymentStatus, paidAmount, dueAmount, dueCollectionDate, discount, vat, items };
  const resetForm = () => {
    setItems([]);
    setCustomerName('Walk-in Customer');
    setPhone('');
    setAddress('');
    setPaymentStatus('Paid');
    setPaidAmount(0);
    setDueAmount(0);
    setDueCollectionDate(today);
    setDiscount(0);
    setVat(5);
  };
  const handleCreateInvoice = () => {
    const createdSale = createSale(sale);
    if (createdSale) {
      setLastInvoice(createdSale);
      resetForm();
    }
  };
  const handlePrintInvoice = () => {
    if (lastInvoice) {
      printInvoice(lastInvoice);
      return;
    }
    const createdSale = createSale(sale);
    if (createdSale) {
      setLastInvoice(createdSale);
      printInvoice(createdSale);
      resetForm();
    }
  };
  return <section className="page sales-grid">
    <div>
      <PageHead eyebrow="Sales system" title="Create invoices with automatic stock update." />
      <select className="full" defaultValue="" onChange={event => addItem(event.target.value)}><option value="" disabled>Search product or scan barcode</option>{products.filter(product => product.stockQuantity > 0).map(product => <option key={product.id} value={product.id}>{product.sku} - {product.productName} - {product.stockQuantity} in stock</option>)}</select>
      <Table heads={['Item', 'Qty', 'Price', 'Line Total']} rows={items.map(item => [`${item.productName} (${item.sku})`, <input className="small-input" type="number" min="1" value={item.quantity} onChange={event => updateQty(item.productId, Number(event.target.value))} />, money(item.retailPrice), money(item.retailPrice * item.quantity)])} empty="No invoice items yet." />
    </div>
    <aside className="invoice">
      <h2><Printer size={20} />Invoice</h2>
      <label>Existing Customer<select value={phone} onChange={event => chooseCustomer(event.target.value)}><option value="">New / walk-in customer</option>{customers.map(customer => <option key={customer.id} value={customer.phone}>{customer.name} - {customer.phone}</option>)}</select></label>
      <label>Customer Information<input value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Customer name" /></label>
      <label>Phone Number<input value={phone} onChange={event => setPhone(event.target.value)} placeholder="Customer phone" /></label>
      <label>Address<input value={address} onChange={event => setAddress(event.target.value)} placeholder="Customer address" /></label>
      <label>Payment Status<select value={paymentStatus} onChange={event => setPaymentStatus(event.target.value)}><option>Paid</option><option>Due</option><option>Partial</option></select></label>
      {paymentStatus === 'Paid' && <label>Paid Amount<input type="number" min="0" value={paidAmount || ''} onChange={event => setPaidAmount(event.target.value === '' ? 0 : Number(event.target.value) || 0)} /></label>}
      {paymentStatus === 'Due' && <label>Due Amount<input type="number" min="0" value={dueAmount || ''} onChange={event => setDueAmount(event.target.value === '' ? 0 : Number(event.target.value) || 0)} /></label>}
      {paymentStatus === 'Partial' && <>
        <label>Paid Amount<input type="number" min="0" value={paidAmount || ''} onChange={event => setPaidAmount(event.target.value === '' ? 0 : Number(event.target.value) || 0)} /></label>
        <label>Due Amount<input type="number" min="0" value={dueAmount || ''} onChange={event => setDueAmount(event.target.value === '' ? 0 : Number(event.target.value) || 0)} /></label>
      </>}
      <label>Due Collection Date<input type="date" value={dueCollectionDate} onChange={event => setDueCollectionDate(event.target.value)} /></label>
      <label>Discount<input type="number" min="0" value={discount} onChange={event => setDiscount(event.target.value === '' ? 0 : parseInt(event.target.value, 10))} /></label>
      <label>VAT %<input type="number" min="0" value={vat} onChange={event => setVat(event.target.value === '' ? 0 : parseInt(event.target.value, 10))} /></label>
      <div className="totals"><span>Subtotal <b>{money(subtotal(items))}</b></span><span>Total <b>{money(saleTotal(sale))}</b></span><span>Remaining <b>{money(saleDue(sale))}</b></span></div>
      <div className="invoice-actions">
        <button className="primary wide" disabled={!items.length} onClick={handleCreateInvoice}>Create Invoice</button>
        <button className="secondary wide" disabled={!items.length && !lastInvoice} onClick={handlePrintInvoice}>Print Invoice</button>
      </div>
      <div className="recent">{sales.slice(0, 4).map(item => <span key={item.id}>{item.id} / {money(saleTotal(item))}</span>)}</div>
    </aside>
  </section>;
}

function Purchases({ products, suppliers, purchases, createPurchase }) {
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [paymentStatus, setPaymentStatus] = useState('Partial');
  const [paidAmount, setPaidAmount] = useState(0);
  const [items, setItems] = useState([]);
  const supplier = suppliers.find(item => item.id === supplierId) || suppliers[0];
  const addItem = id => {
    const product = products.find(item => item.id === id);
    if (!product) return;
    setItems(previous => previous.some(item => item.productId === id) ? previous.map(item => item.productId === id ? { ...item, quantity: item.quantity + 1 } : item) : [...previous, { productId: product.id, productName: product.productName, quantity: 1, purchasePrice: product.purchasePrice }]);
  };
  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.purchasePrice, 0);
  return <section className="page sales-grid">
    <div>
      <PageHead eyebrow="Purchase management" title="Supplier invoices, purchase history and automatic stock increase." />
      <select className="full" defaultValue="" onChange={event => addItem(event.target.value)}><option value="" disabled>Add product to purchase invoice</option>{products.map(product => <option key={product.id} value={product.id}>{product.sku} - {product.productName}</option>)}</select>
      <Table heads={['Product', 'Qty', 'Purchase Price', 'Line Total']} rows={items.map(item => [item.productName, <input className="small-input" type="number" min="1" value={item.quantity} onChange={event => setItems(previous => previous.map(row => row.productId === item.productId ? { ...row, quantity: Number(event.target.value) } : row))} />, <input className="small-input" type="number" min="1" value={item.purchasePrice} onChange={event => setItems(previous => previous.map(row => row.productId === item.productId ? { ...row, purchasePrice: Number(event.target.value) } : row))} />, money(item.quantity * item.purchasePrice)])} empty="No purchase items yet." />
      <Panel title="Purchase History" icon={Truck}><List items={purchases.map(purchase => [purchase.id, `${purchase.supplierName} - ${money(purchase.totalAmount)} - ${purchase.paymentStatus}`])} /></Panel>
    </div>
    <aside className="invoice">
      <h2><Truck size={20} />Purchase Invoice</h2>
      <label>Supplier<select value={supplierId} onChange={event => setSupplierId(event.target.value)}>{suppliers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Payment Status<select value={paymentStatus} onChange={event => setPaymentStatus(event.target.value)}><option>Paid</option><option>Due</option><option>Partial</option></select></label>
      <label>Paid Amount<input type="number" min="0" value={paidAmount} onChange={event => setPaidAmount(Number(event.target.value))} /></label>
      <div className="totals"><span>Total <b>{money(totalAmount)}</b></span><span>Remaining <b>{money(Math.max(0, totalAmount - paidAmount))}</b></span></div>
      <button className="primary wide" disabled={!items.length || !supplier} onClick={() => { createPurchase({ supplierId: supplier.id, supplierName: supplier.name, paymentStatus, paidAmount, totalAmount, items }); setItems([]); }}>Save Purchase</button>
    </aside>
  </section>;
}

function Suppliers({ suppliers, purchases, createSupplier }) {
  const submit = event => {
    event.preventDefault();
    createSupplier(Object.fromEntries(new FormData(event.currentTarget)));
    event.currentTarget.reset();
  };
  return <section className="page">
    <PageHead eyebrow="Supplier management" title="Supplier information, payments and due management." />
    <form className="form-grid compact-form" onSubmit={submit}>
      <input name="name" required placeholder="Supplier name" />
      <input name="phone" required placeholder="Phone number" />
      <input name="address" required placeholder="Address" />
      <input name="dueAmount" type="number" min="0" placeholder="Opening due" />
      <button className="primary">Add Supplier</button>
    </form>
    <Table heads={['Supplier', 'Phone', 'Address', 'Due', 'Purchase History']} rows={suppliers.map(supplier => [supplier.name, supplier.phone, supplier.address, money(supplier.dueAmount), purchases.filter(purchase => purchase.supplierId === supplier.id).length])} />
  </section>;
}

function Customers({ customers, sales }) {
  return <section className="page">
    <PageHead eyebrow="Customer management" title="Customer information, purchase history and due history." />
    <Table heads={['Customer', 'Phone', 'Address', 'Purchases', 'Total Due']} rows={customers.map(customer => {
      const customerSales = sales.filter(sale => sale.phone === customer.phone || sale.customerName === customer.name);
      return [customer.name, customer.phone, customer.address, customerSales.length, money(customerSales.reduce((sum, sale) => sum + saleDue(sale), 0))];
    })} />
  </section>;
}

function Dues({ sales, duePayments, collectDue }) {
  const dueSales = sales.filter(sale => saleDue(sale) > 0);
  return <section className="page">
    <PageHead eyebrow="Due management" title="Track customer dues, reminders, partial payments and collections." />
    <Table heads={['Customer', 'Phone', 'Products', 'Total', 'Paid', 'Remaining', 'Collection Date', 'Collect']} rows={dueSales.map(sale => [sale.customerName, sale.phone || 'N/A', sale.items.map(item => item.productName).join(', '), money(saleTotal(sale)), money(salePaid(sale)), money(saleDue(sale)), sale.dueCollectionDate || 'N/A', <DueAction key={sale.id} sale={sale} collectDue={collectDue} />])} empty="No customer dues right now." />
    <Panel title="Payment History" icon={WalletCards}><List items={duePayments.map(payment => [payment.customerName, `${money(payment.amount)} - ${payment.date} - ${payment.note}`])} empty="No due payment history." /></Panel>
  </section>;
}

function DueAction({ sale, collectDue }) {
  const [amount, setAmount] = useState(saleDue(sale));
  return <div className="inline-actions"><input type="number" min="1" max={saleDue(sale)} value={amount} onChange={event => setAmount(Number(event.target.value))} /><button onClick={() => collectDue(sale.id, amount, 'Due collection')}>Collect</button><button onClick={() => collectDue(sale.id, saleDue(sale), 'Marked paid')}>Mark Paid</button></div>;
}

function Reports({ products, sales, purchases, duePayments, metrics }) {
  const best = products.map(product => ({ ...product, sold: sales.reduce((sum, sale) => sum + sale.items.filter(item => item.productId === product.id).reduce((itemSum, item) => itemSum + item.quantity, 0), 0) })).sort((a, b) => b.sold - a.sold).slice(0, 6);
  return <section className="page">
    <PageHead eyebrow="Reports" title="Daily sales, monthly sales, profit and stock visibility." />
    <div className="metrics"><Metric icon={BarChart3} label="Profit Report" value={money(metrics.profit)} /><Metric icon={ShoppingCart} label="Monthly Sales" value={money(metrics.monthlySales)} /><Metric icon={Archive} label="Stock Report" value={money(metrics.totalStockValue)} /><Metric icon={AlertTriangle} label="Low Stock" value={metrics.lowStockProducts.length} /><Metric icon={WalletCards} label="Due Report" value={money(metrics.dueAmount)} /><Metric icon={WalletCards} label="Collection Report" value={money(duePayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0))} /><Metric icon={Truck} label="Purchase Report" value={money(purchases.reduce((sum, purchase) => sum + Number(purchase.totalAmount || 0), 0))} /><Metric icon={BarChart3} label="Yearly Sales" value={money(metrics.totalSales)} /></div>
    <div className="split"><Panel title="Best Selling Products" icon={BarChart3}><List items={best.map(product => [product.productName, `${product.sold} sold`])} /></Panel><Panel title="Low Stock Report" icon={AlertTriangle}><List items={metrics.lowStockProducts.map(product => [product.productName, `${product.stockQuantity} remaining`])} empty="All stock levels are healthy." /></Panel></div>
    <Table heads={['Invoice', 'Date', 'Customer', 'Payment', 'Total']} rows={sales.map(sale => [sale.id, sale.date, sale.customerName, sale.paymentStatus, money(saleTotal(sale))])} />
  </section>;
}

function Excel({ products, categories, setProducts, setCategories, addLog, flash }) {
  const [importMode, setImportMode] = useState('products');
  const exportCsv = () => {
    const rows = [['Category', 'Subcategory', 'Brand', 'Product Name', 'Model', 'SKU', 'Barcode', 'Purchase Price', 'Wholesale Price', 'Retail Price', 'Stock Quantity', 'Minimum Stock Alert'], ...products.map(product => [product.category, product.subcategory, product.brand, product.productName, product.model, product.sku, product.barcode, product.purchasePrice, product.wholesalePrice, product.retailPrice, product.stockQuantity, product.minimumStockAlert])];
    download('bike-parts-products.csv', rows.map(row => row.join(',')).join('\n'), 'text/csv');
  };
  const bulkStock = () => {
    setProducts(previous => previous.map((product, index) => index < 5 ? { ...product, stockQuantity: product.stockQuantity + 5, lastUpdated: today, stockHistory: [{ date: today, type: 'Stock In', quantity: 5, note: 'Bulk stock update' }, ...(product.stockHistory || [])] } : product));
    addLog('Bulk stock update applied to first five products');
    flash('Bulk stock update complete');
  };
  const bulkPrice = () => {
    setProducts(previous => previous.map((product, index) => {
      if (index >= 5) return product;
      const retailPrice = Math.round(product.retailPrice * 1.05);
      return { ...product, retailPrice, lastUpdated: today, profitPercentage: Math.round(((retailPrice - product.purchasePrice) / product.purchasePrice) * 100), priceHistory: [{ date: today, purchasePrice: product.purchasePrice, wholesalePrice: product.wholesalePrice, retailPrice, note: 'Bulk price update' }, ...(product.priceHistory || [])] };
    }));
    addLog('Bulk price update applied to first five products');
    flash('Bulk price update complete');
  };
  const exportCategories = () => {
    const rows = [['Category', 'Subcategories'], ...Object.entries(categories).map(([name, children]) => [name, children.join('|')])];
    download('bike-parts-categories.csv', rows.map(row => row.join(',')).join('\n'), 'text/csv');
  };
  const downloadTemplate = () => {
    const worksheet = XLSX.utils.aoa_to_sheet([
      ['Category', 'Subcategory', 'Brand', 'Product Name', 'Model', 'Variant', 'SKU', 'Barcode', 'Purchase Price', 'Wholesale Price', 'Retail Price', 'Stock Quantity', 'Minimum Stock Alert'],
      ['Engine Oil', 'Semi Synthetic', 'Shell', 'Advance AX7', '10W30', '1 Liter', 'BP-1001', '8801700001', '590', '720', '860', '16', '6'],
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template');
    const file = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([new Uint8Array(file)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'bike-parts-import-template.xlsx';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const triggerImport = mode => {
    setImportMode(mode);
    document.getElementById('excel-upload-input')?.click();
  };
  const handleImport = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls'].includes(extension || '')) {
      flash('Only .xlsx and .xls files are supported.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = ({ target }) => {
      try {
        const workbook = XLSX.read(target.result, { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
        if (importMode === 'products') {
          const mapped = rows.filter(row => row.category || row.productName || row.sku || row.barcode).map((row, index) => ({
            id: `P-${Date.now()}-${index}`,
            category: row.category || 'Uncategorized',
            subcategory: row.subcategory || 'General',
            brand: row.brand || 'Imported',
            productName: row.productName || `Imported Product ${index + 1}`,
            model: row.model || '',
            variant: row.variant || '',
            sku: row.sku || `BP-IM-${index + 1}`,
            barcode: row.barcode || `IM-${index + 1}`,
            purchasePrice: Number(row.purchasePrice || 0),
            wholesalePrice: Number(row.wholesalePrice || 0),
            retailPrice: Number(row.retailPrice || 0),
            stockQuantity: Number(row.stockQuantity || 0),
            minimumStockAlert: Number(row.minimumStockAlert || 0),
            purchaseDate: today,
            supplierName: 'Imported',
            description: 'Imported from Excel',
            lastUpdated: today,
            manufacturingDate: '',
            expiryDate: '',
            image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80',
            stockHistory: [{ date: today, type: 'Stock In', quantity: Number(row.stockQuantity || 0), note: 'Imported from Excel' }],
            purchaseHistory: [],
            salesHistory: [],
            priceHistory: [{ date: today, purchasePrice: Number(row.purchasePrice || 0), wholesalePrice: Number(row.wholesalePrice || 0), retailPrice: Number(row.retailPrice || 0), note: 'Imported from Excel' }],
          }));
          setProducts(previous => [...mapped, ...previous]);
          addLog(`Imported ${mapped.length} products from Excel`);
          flash(`Imported ${mapped.length} products`);
        }
        if (importMode === 'stock') {
          const updated = rows.filter(row => row.sku || row.barcode || row.productName).length;
          setProducts(previous => previous.map(product => {
            const match = rows.find(row => String(row.sku || '').toLowerCase() === String(product.sku || '').toLowerCase() || String(row.barcode || '').toLowerCase() === String(product.barcode || '').toLowerCase() || String(row.productName || '').toLowerCase() === String(product.productName || '').toLowerCase());
            if (!match) return product;
            const quantity = Number(match.stockQuantity || match.quantity || match['Stock Quantity'] || 0);
            return { ...product, stockQuantity: Math.max(0, product.stockQuantity + quantity), lastUpdated: today, stockHistory: [{ date: today, type: 'Stock In', quantity: Math.abs(quantity), note: 'Bulk stock update from Excel' }, ...(product.stockHistory || [])] };
          }));
          addLog(`Updated stock for ${updated} rows from Excel`);
          flash(`Bulk stock update applied to ${updated} rows`);
        }
        if (importMode === 'price') {
          const updated = rows.filter(row => row.sku || row.barcode || row.productName).length;
          setProducts(previous => previous.map(product => {
            const match = rows.find(row => String(row.sku || '').toLowerCase() === String(product.sku || '').toLowerCase() || String(row.barcode || '').toLowerCase() === String(product.barcode || '').toLowerCase() || String(row.productName || '').toLowerCase() === String(product.productName || '').toLowerCase());
            if (!match) return product;
            const retailPrice = Number(match.retailPrice || match.price || match['Retail Price'] || 0);
            if (!retailPrice) return product;
            return { ...product, retailPrice, lastUpdated: today, profitPercentage: Math.round(((retailPrice - product.purchasePrice) / product.purchasePrice) * 100), priceHistory: [{ date: today, purchasePrice: product.purchasePrice, wholesalePrice: product.wholesalePrice, retailPrice, note: 'Bulk price update from Excel' }, ...(product.priceHistory || [])] };
          }));
          addLog(`Updated price for ${updated} rows from Excel`);
          flash(`Bulk price update applied to ${updated} rows`);
        }
        if (importMode === 'categories') {
          const nextCategories = { ...categories };
          rows.filter(row => row.category || row.subcategory).forEach(row => {
            const category = String(row.category || row.Category || 'Uncategorized');
            const subcategory = String(row.subcategory || row.Subcategory || 'General');
            if (!nextCategories[category]) nextCategories[category] = [];
            if (!nextCategories[category].includes(subcategory)) nextCategories[category] = [...nextCategories[category], subcategory];
          });
          setCategories(nextCategories);
          addLog(`Imported ${rows.length} category rows from Excel`);
          flash('Bulk categories imported');
        }
      } catch (error) {
        flash('Unable to parse the selected Excel file.');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };
  return <section className="page">
    <PageHead eyebrow="Excel features" title="Import, export, bulk product upload and stock updates." />
    <input id="excel-upload-input" type="file" accept=".xlsx,.xls" className="hidden-input" onChange={handleImport} />
    <div className="tool-grid"><Tool icon={Download} title="Excel Export" text="Download the product catalog as CSV." action={exportCsv} /><Tool icon={Upload} title="Excel Import" text="Import products from an Excel workbook." action={() => triggerImport('products')} /><Tool icon={FileSpreadsheet} title="Bulk Stock Update" text="Update stock values from an Excel sheet." action={() => triggerImport('stock')} /><Tool icon={BarChart3} title="Bulk Price Update" text="Update prices from an Excel sheet." action={() => triggerImport('price')} /><Tool icon={Download} title="Bulk Category Export" text="Download category and subcategory data." action={exportCategories} /><Tool icon={Upload} title="Bulk Category Import" text="Import categories and subcategories from Excel." action={() => triggerImport('categories')} /></div>
    <div className="form-grid compact-form"><button className="secondary" onClick={downloadTemplate}>Download sample template</button><span className="empty">Supported formats: .xlsx and .xls</span></div>
  </section>;
}

function UsersView({ users, addUser, removeUser, changeUserRole, updateUserStatus }) {
  const submit = event => {
    event.preventDefault();
    addUser(Object.fromEntries(new FormData(event.currentTarget)));
    event.currentTarget.reset();
  };
  return <section className="page">
    <PageHead eyebrow="Multi-user access" title="Add users, remove users and manage role access." />
    <form className="form-grid compact-form" onSubmit={submit}>
      <input name="name" required placeholder="User name" />
      <input name="email" required type="email" placeholder="Email address" />
      <input name="phone" required placeholder="Phone number" />
      <input name="password" required type="password" placeholder="Temporary password" />
      <select name="role" defaultValue="Sales User"><option>Admin</option><option>Store Manager</option><option>Sales User</option></select>
      <button className="primary">Add User</button>
    </form>
    <Table heads={['Name', 'Email', 'Phone', 'Role', 'Status', 'Actions']} rows={users.map(user => [
      user.name,
      user.email,
      user.phone || 'N/A',
      <select value={user.role} onChange={event => changeUserRole(user.id, event.target.value)}><option>Admin</option><option>Store Manager</option><option>Sales User</option></select>,
      <span className={`status-badge ${String(user.status).toLowerCase().replaceAll(' ', '-')}`}>{user.status}</span>,
      <div className="inline-actions">
        {user.status === 'Pending Approval' && <button onClick={() => updateUserStatus(user.id, 'Approved')}>Approve</button>}
        {user.status === 'Pending Approval' && <button onClick={() => updateUserStatus(user.id, 'Rejected')}>Reject</button>}
        {user.status !== 'Deactivated' && <button onClick={() => updateUserStatus(user.id, 'Deactivated')}>Deactivate</button>}
        {user.status === 'Deactivated' && <button onClick={() => updateUserStatus(user.id, 'Approved')}>Reactivate</button>}
        <button className="danger-button" onClick={() => removeUser(user.id)}>Remove</button>
      </div>,
    ])} />
  </section>;
}

function CustomerPanel({ currentUser, sales, updateCurrentUserProfile, printInvoice }) {
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const customerSales = sales.filter(sale => sale.phone === currentUser?.phone || sale.customerName === currentUser?.name);
  const saveProfile = () => {
    updateCurrentUserProfile({ name, phone, address });
  };
  return <section className="page">
    <PageHead eyebrow="Customer portal" title="View your profile, orders and invoices in one place." />
    <div className="customer-panel">
      <div className="panel">
        <h2>Profile</h2>
        <div className="form-grid compact-form">
          <input value={name} onChange={event => setName(event.target.value)} placeholder="Full name" />
          <input value={phone} onChange={event => setPhone(event.target.value)} placeholder="Phone" />
          <input value={address} onChange={event => setAddress(event.target.value)} placeholder="Address" />
          <button className="primary" onClick={saveProfile}>Update Profile</button>
        </div>
      </div>
      <div className="split">
        <Panel title="My Orders" icon={ShoppingCart}><div className="list">{customerSales.length ? customerSales.map(sale => <div key={sale.id}><b>{sale.id}</b><span>{sale.customerName} / {sale.paymentStatus} / {money(saleTotal(sale))}</span></div>) : <p className="empty">No orders yet.</p>}</div></Panel>
        <Panel title="Invoice History" icon={ReceiptText}><div className="list">{customerSales.length ? customerSales.map(sale => <div key={`${sale.id}-invoice`}><b>{sale.id}</b><span>{sale.date} / {money(saleTotal(sale))}</span><button className="secondary" onClick={() => printInvoice(sale)}>Download</button></div>) : <p className="empty">No invoices yet.</p>}</div></Panel>
      </div>
      <Panel title="Order Status" icon={Truck}><List items={customerSales.map(sale => [sale.id, `${sale.paymentStatus} / Due: ${money(saleDue(sale))}`])} empty="No active orders." /></Panel>
    </div>
  </section>;
}

function TrashBin({ trash, restoreTrash, permanentDeleteTrash }) {
  const section = (title, type, rows) => <Panel title={title} icon={Archive}>
    <Table heads={['Item', 'Details', 'Delete Date', 'Deleted By', 'Actions']} rows={rows} empty={`No ${title.toLowerCase()} in Trash Bin.`} />
  </Panel>;
  const actions = (type, id) => <div className="inline-actions"><button onClick={() => restoreTrash(type, id)}>Restore</button><button className="danger-button" onClick={() => permanentDeleteTrash(type, id)}>Permanent Delete</button></div>;
  return <section className="page">
    <PageHead eyebrow="Admin trash bin" title="Restore deleted data or permanently delete it." />
    <div className="trash-grid">
      {section('Deleted Categories', 'categories', trash.categories.map(item => [item.name, `${(item.subcategories || []).length} subcategories`, item.deletedAt, item.deletedBy, actions('categories', item.id)]))}
      {section('Deleted Subcategories', 'subcategories', trash.subcategories.map(item => [item.name, item.categoryName, item.deletedAt, item.deletedBy, actions('subcategories', item.id)]))}
      {section('Deleted Products', 'products', trash.products.map(item => [item.productName, `${item.category} / ${item.sku}`, item.deletedAt, item.deletedBy, actions('products', item.trashId)]))}
      {section('Deleted Users', 'users', trash.users.map(item => [item.name, `${item.email} / ${item.role}`, item.deletedAt, item.deletedBy, actions('users', item.trashId)]))}
    </div>
  </section>;
}

function Backup({ products, sales, customers, suppliers, purchases, duePayments, users, trash, logs, setProducts, setSales, setCustomers, setSuppliers, setPurchases, setDuePayments, setUsers, setTrash, setLogs, flash }) {
  const [payload, setPayload] = useState('');
  const backup = () => download('bike-parts-backup.json', JSON.stringify({ products, sales, customers, suppliers, purchases, duePayments, users, trash, logs }, null, 2), 'application/json');
  const restore = () => {
    const parsed = JSON.parse(payload);
    setProducts(parsed.products || products);
    setSales(parsed.sales || sales);
    setCustomers(parsed.customers || customers);
    setSuppliers(parsed.suppliers || suppliers);
    setPurchases(parsed.purchases || purchases);
    setDuePayments(parsed.duePayments || duePayments);
    setUsers(parsed.users || users);
    setTrash(parsed.trash || trash);
    setLogs(parsed.logs || logs);
    flash('Backup restored');
  };
  return <section className="page"><PageHead eyebrow="Backup & restore" title="Export or restore operational data." /><div className="backup"><button className="primary" onClick={backup}><DatabaseBackup size={18} />Download Backup</button><textarea value={payload} onChange={event => setPayload(event.target.value)} placeholder="Paste backup JSON here to restore" /><button className="secondary" onClick={restore}>Restore Backup</button></div></section>;
}

function Metric({ icon: Icon, label, value }) {
  return <article className="metric"><Icon size={23} /><span>{label}</span><b>{value}</b></article>;
}

function PageHead({ eyebrow, title, action }) {
  return <div className="page-head"><div><p>{eyebrow}</p><h1>{title}</h1></div>{action}</div>;
}

function Panel({ title, icon: Icon, children }) {
  return <section className="panel"><h2>{title}{Icon && <Icon size={19} />}</h2>{children}</section>;
}

function List({ items, empty = 'No records yet.' }) {
  return items.length ? <div className="list">{items.map(([title, detail]) => <div key={`${title}-${detail}`}><b>{title}</b><span>{detail}</span></div>)}</div> : <p className="empty">{empty}</p>;
}

function Table({ heads, rows, empty = 'No data available.' }) {
  return <div className="table"><table><thead><tr>{heads.map(head => <th key={head}>{head}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>) : <tr><td colSpan={heads.length}>{empty}</td></tr>}</tbody></table></div>;
}

function Name({ product }) {
  return <div className="name"><b>{product.productName}</b><span>{product.brand} / {product.sku}</span></div>;
}

function Tool({ icon: Icon, title, text, action }) {
  return <button className="tool" onClick={action}><Icon size={30} /><b>{title}</b><span>{text}</span></button>;
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
