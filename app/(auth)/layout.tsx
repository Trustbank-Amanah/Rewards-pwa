export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: '#F4F4F2' }}
    >
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}