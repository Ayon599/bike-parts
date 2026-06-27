# Bike Parts Inventory, Sales & Due Management System

A clean Next.js project for managing motorcycle spare-parts products, stock, invoices, customer dues, suppliers, purchases, reports, categories, users, and operational activity.

## Included

- Admin, Sales User, and Store Manager role views
- Product hierarchy: Category -> Subcategory -> Brand -> Product -> Model -> Variant
- Category and subcategory management
- Product pricing, SKU, barcode, stock, low-stock alert, expiry, and image fields
- Add stock, stock out, stock transfer, and automatic stock decrease on sale
- Purchase invoices with supplier selection and automatic stock increase
- Supplier records with supplier due tracking
- Customer records with purchase and due history
- Invoice creation with phone, address, discount, VAT, payment status, paid amount, due collection date, and print-ready summary
- Due management with remaining amount, reminders, partial payment, mark-paid action, and payment history
- Dashboard cards, low-stock list, due amount, notifications, recent sales, recent payments, activity logs
- Daily/monthly/yearly sales, profit, stock, low-stock, due, collection, purchase, and best-selling reports
- CSV export, CSV import placeholder, bulk stock update, bulk price update, category export/import placeholders, backup and restore controls
- Dark mode, responsive layout, search, filtering, and product images

## Tech Direction

- Frontend: Next.js, Tailwind CSS foundation, shadcn-style local UI patterns
- Backend target: Node.js with Express.js or NestJS
- Database target: PostgreSQL
- Authentication target: JWT
- Deployment target: VPS or cloud server

## Run

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000`.
