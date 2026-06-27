import './globals.css';
import { AuthProvider } from './providers';

export const metadata = {
  title: 'Bike Parts Inventory & Sales',
  description: 'Inventory and sales management for motorcycle spare parts and accessories.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
