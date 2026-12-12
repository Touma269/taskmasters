"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DAYS,
  formatSchedule,
  getData,
  getUsers,
  saveData,
  saveUsers,
  setSession,
  uid,
} from "@/lib/auth";

const emptyClass = { name: "", days: [], start: "08:00", end: "09:00" };

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [available, setAvailable] = useState([]);
  const [picked, setPicked] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [classForm, setClassForm] = useState(emptyClass);

  useEffect(() => {
    setAvailable(getData().classes);
  }, []);

  const toggleDay = (d) => {
    setClassForm((f) => ({
      ...f,
      days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d],
    }));
  };

  const addDraft = () => {
    const className = classForm.name.trim();
    if (!className) {
      setError("Enter a class name.");
      return;
    }
    if (classForm.days.length === 0) {
      setError("Pick at least one day for the class.");
      return;
    }
    if (classForm.end <= classForm.start) {
      setError("The end time must be after the start time.");
      return;
    }
    setDrafts([
      ...drafts,
      {
        id: uid(),
        name: className,
        days: DAYS.filter((d) => classForm.days.includes(d)),
        start: classForm.start,
        end: classForm.end,
      },
    ]);
    setClassForm(emptyClass);
    setError("");
  };

  const togglePick = (id) => {
    setPicked(
      picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Please fill in your email and password.");
      return;
    }

    const users = getUsers();

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Please enter your name.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (users.some((u) => u.email === cleanEmail)) {
        setError("An account with that email already exists.");
        return;
      }

      const newUser = {
        id: uid(),
        name: name.trim(),
        email: cleanEmail,
        password,
        role,
      };

      const data = getData();
      let classes = data.classes;

      if (role === "teacher") {
        classes = [
          ...classes,
          ...drafts.map((d) => ({
            ...d,
            teacherId: newUser.id,
            teacherName: newUser.name,
            studentIds: [],
          })),
        ];
      } else {
        classes = classes.map((c) =>
          picked.includes(c.id)
            ? { ...c, studentIds: [...(c.studentIds || []), newUser.id] }
            : c
        );
      }

      saveUsers([...users, newUser]);
      saveData({ ...data, classes });
      setSession(newUser.id);
      router.push("/dashboard");
      return;
    }

    const user = users.find(
      (u) => u.email === cleanEmail && u.password === password
    );
    if (!user) {
      setError("Wrong email or password.");
      return;
    }
    if (user.role !== role) {
      setError(
        `This is a ${user.role} account. Switch the role above to ${user.role}.`
      );
      return;
    }
    setSession(user.id);
    router.push("/dashboard");
  };

  return (
    <>
      <header className="nav">
        <Link href="/" className="logo">
          TaskMasters
        </Link>
      </header>

      <main className="auth-wrap">
        <div className="auth-card">
          <h2>{mode === "login" ? "Log In" : "Create Account"}</h2>

          <div className="role-toggle">
            <button
              type="button"
              className={role === "student" ? "tab active" : "tab"}
              onClick={() => {
                setRole("student");
                setError("");
              }}
            >
              Student
            </button>
            <button
              type="button"
              className={role === "teacher" ? "tab active" : "tab"}
              onClick={() => {
                setRole("teacher");
                setError("");
              }}
            >
              Teacher
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <div className="field">
                <label>Full name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
            )}

            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>

            {mode === "signup" && role === "teacher" && (
              <>
                <h3 className="section-title">Your classes</h3>

                {drafts.map((d) => (
                  <div className="draft-item" key={d.id}>
                    <span>
                      <strong>{d.name}</strong>
                      <span className="muted"> · {formatSchedule(d)}</span>
                    </span>
                    <button
                      type="button"
                      className="link danger"
                      onClick={() =>
                        setDrafts(drafts.filter((x) => x.id !== d.id))
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <div className="stack">
                  <input
                    placeholder="Class name (e.g. Math 101)"
                    value={classForm.name}
                    onChange={(e) =>
                      setClassForm({ ...classForm, name: e.target.value })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addDraft();
                      }
                    }}
                  />
                  <div className="chips">
                    {DAYS.map((d) => (
                      <button
                        type="button"
                        key={d}
                        className={
                          classForm.days.includes(d) ? "chip active" : "chip"
                        }
                        onClick={() => toggleDay(d)}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  <div className="time-row">
                    <label className="field-inline">
                      Start time
                      <input
                        type="time"
                        value={classForm.start}
                        onChange={(e) =>
                          setClassForm({ ...classForm, start: e.target.value })
                        }
                      />
                    </label>
                    <label className="field-inline">
                      End time
                      <input
                        type="time"
                        value={classForm.end}
                        onChange={(e) =>
                          setClassForm({ ...classForm, end: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={addDraft}
                  >
                    Add this class
                  </button>
                </div>
              </>
            )}

            {mode === "signup" && role === "student" && (
              <>
                <h3 className="section-title">Your subjects</h3>
                {available.length === 0 ? (
                  <p className="muted note">
                    No classes are available yet. You can join subjects after
                    you log in.
                  </p>
                ) : (
                  <div className="check-list">
                    {available.map((c) => (
                      <label className="check-item" key={c.id}>
                        <input
                          type="checkbox"
                          checked={picked.includes(c.id)}
                          onChange={() => togglePick(c.id)}
                        />
                        <span>
                          <strong>{c.name}</strong>
                          <span className="meta">
                            {c.teacherName || "Teacher"} · {formatSchedule(c)}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </>
            )}

            {error && <div className="error">{error}</div>}

            <button type="submit" className="btn btn-full">
              {mode === "login" ? `Log in as ${role}` : `Sign up as ${role}`}
            </button>
          </form>

          <p className="switch">
            {mode === "login" ? (
              <>
                No account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                >
                  Log in
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </>
  );
}