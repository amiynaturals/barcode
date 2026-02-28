import './globals.css';

export const metadata = {
  title: 'Amiy Inventory Tracker',
  description: 'Track your Shopify inventory with barcode management',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
