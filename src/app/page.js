import Link from "next/link";

const features = [
  {
    title: "Classrooms",
    text: "Create classes and keep every subject organized in one place.",
  },
  {
    title: "Assignments",
    text: "Add assignments with due dates and point values, and never miss a deadline.",
  },
  {
    title: "Grades",
    text: "Record scores and see your percentage for each class automatically.",
  },
];

export default function Home() {
  return (
    <>
      <header className="nav">
        <span className="logo">TaskMasters</span>
        <Link href="/dashboard" className="btn">
          Open Dashboard
        </Link>
      </header>

      <main>
        <section className="hero">
          <h1>Run your classroom without the chaos.</h1>
          <p>
            TaskMasters helps you manage classes, assignments and grades in one
            simple dashboard.
          </p>
          <Link href="/dashboard" className="btn btn-big">
            Get Started
          </Link>
        </section>

        <section className="features">
          {features.map((f) => (
            <div className="card" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="footer">© 2026 TaskMasters</footer>
    </>
  );
}