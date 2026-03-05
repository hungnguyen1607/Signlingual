export const metadata = {
  title: 'SignLingo API',
  description: 'API backend for SignLingo',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
