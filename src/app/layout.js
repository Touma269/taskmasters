import "./globals.css";

export const metadata = {
  title: "TaskMasters",
  description: "Classes, assignments and grades in one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}