import './globals.css';

export const metadata = {
  title: 'Family Expense',
  description: 'Track our family income, expenses and money sources',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Expenses', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f5c55',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
