"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DAYS,
  clearSession,
  formatSchedule,
  formatTime,
  getData,
  getSession,
  getUsers,
  saveData,
  uid,
} from "@/lib/auth";

const emptyClassForm = { name: "", days: [], start: "08:00", end: "09:00" };

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState("classes");
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(null);
  const [classForm, setClassForm] = useState(emptyClassForm);
  const [classError, setClassError] = useState("");
  const [form, setForm] = useState({
    classId: "",
    title: "",
    due: "",
    dueTime: "23:59",
    points: 100,
  });
  const [formError, setFormError] = useState("");

  useEffect(() => {
  setNow(Date.now());
  const session = getSession();
    if (!session) {
      router.replace("/login");
      return;
    }
    setUser(session);
    setUsers(getUsers());
    const data = getData();
    setClasses(data.classes);
    setAssignments(data.assignments);
    setLoaded(true);
  }, [router]);

  useEffect(() => {
    if (user) setUsers(getUsers());
  }, [user, tab]);

  useEffect(() => {
    if (!loaded) return;
    try {
      saveData({ classes, assignments });
    } catch {}
  }, [classes, assignments, loaded]);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  if (!user || !loaded) {
    return (
      <main className="container">
        <p className="muted">Loading…</p>
      </main>
    );
  }

  const isTeacher = user.role === "teacher";

  const myClasses = isTeacher
    ? classes.filter((c) => c.teacherId === user.id)
    : classes.filter((c) => (c.studentIds || []).includes(user.id));

  const availableClasses = classes.filter(
    (c) => !(c.studentIds || []).includes(user.id)
  );

  const myClassIds = myClasses.map((c) => c.id);

  const dueAtOf = (a) =>
    a.due ? new Date(`${a.due}T${a.dueTime || "23:59"}`).getTime() : null;

  const isExpired = (a) => {
    const t = dueAtOf(a);
    return t !== null && now > t;
  };

  const timeLeft = (a) => {
    const t = dueAtOf(a);
    if (t === null) return "No deadline";
    const diff = t - now;
    if (diff <= 0) return "Expired";
    const mins = Math.ceil(diff / 60000);
    const d = Math.floor(mins / 1440);
    const h = Math.floor((mins % 1440) / 60);
    const m = mins % 60;
    if (d > 0) return `Due in ${d}d ${h}h`;
    if (h > 0) return `Due in ${h}h ${m}m`;
    return `Due in ${m}m`;
  };

  const dueLabel = (a) =>
    a.due ? `${a.due} · ${formatTime(a.dueTime || "23:59")}` : "No deadline";

  const myAssignments = assignments
    .filter((a) => myClassIds.includes(a.classId))
    .sort((a, b) => {
      const ea = isExpired(a);
      const eb = isExpired(b);
      if (ea !== eb) return ea ? 1 : -1;
      return (dueAtOf(a) ?? 8.64e15) - (dueAtOf(b) ?? 8.64e15);
    });

  const getClassName = (id) =>
    classes.find((c) => c.id === id)?.name || "Unknown";

  const scoreOf = (assignment, studentId) => {
    const s = (assignment.scores || {})[studentId];
    return typeof s === "number" ? s : null;
  };

  const percentFor = (classId, studentId) => {
    const graded = assignments.filter(
      (a) => a.classId === classId && scoreOf(a, studentId) !== null
    );
    const earned = graded.reduce((sum, a) => sum + scoreOf(a, studentId), 0);
    const total = graded.reduce((sum, a) => sum + a.points, 0);
    return total ? Math.round((earned / total) * 1000) / 10 : null;
  };

  const submissionStats = (a) => {
    const cls = classes.find((c) => c.id === a.classId);
    const ids = cls?.studentIds || [];
    const done = ids.filter((id) => (a.submissions || {})[id]).length;
    return `${done}/${ids.length} done`;
  };

  const statusFor = (a, studentId) => {
    if ((a.submissions || {})[studentId]) return "Submitted";
    return isExpired(a) ? "Missing" : "Pending";
  };

  const logout = () => {
    clearSession();
    router.push("/login");
  };

  const toggleDay = (d) => {
    setClassForm((f) => ({
      ...f,
      days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d],
    }));
  };

  const addClass = (e) => {
    e.preventDefault();
    const className = classForm.name.trim();
    if (!className) {
      setClassError("Enter a class name.");
      return;
    }
    if (classForm.days.length === 0) {
      setClassError("Pick at least one day for the class.");
      return;
    }
    if (classForm.end <= classForm.start) {
      setClassError("The end time must be after the start time.");
      return;
    }
    setClasses([
      ...classes,
      {
        id: uid(),
        name: className,
        teacherId: user.id,
        teacherName: user.name,
        days: DAYS.filter((d) => classForm.days.includes(d)),
        start: classForm.start,
        end: classForm.end,
        studentIds: [],
      },
    ]);
    setClassForm(emptyClassForm);
    setClassError("");
  };

  const deleteClass = (id) => {
    setClasses(classes.filter((c) => c.id !== id));
    setAssignments(assignments.filter((a) => a.classId !== id));
  };

  const enroll = (id) => {
    setClasses(
      classes.map((c) =>
        c.id === id
          ? { ...c, studentIds: [...(c.studentIds || []), user.id] }
          : c
      )
    );
  };

  const drop = (id) => {
    setClasses(
      classes.map((c) =>
        c.id === id
          ? { ...c, studentIds: (c.studentIds || []).filter((s) => s !== user.id) }
          : c
      )
    );
  };

  const addAssignment = (e) => {
    e.preventDefault();
    const classId = form.classId || myClasses[0]?.id;
    const title = form.title.trim();
    if (!classId) {
      setFormError("Add a class first.");
      return;
    }
    if (!title) {
      setFormError("Enter a title.");
      return;
    }
    if (!form.due) {
      setFormError("Choose a due date.");
      return;
    }
    const dueTime = form.dueTime || "23:59";
    if (new Date(`${form.due}T${dueTime}`).getTime() <= Date.now()) {
      setFormError("The due date and time must be in the future.");
      return;
    }
    setAssignments([
      ...assignments,
      {
        id: uid(),
        classId,
        title,
        due: form.due,
        dueTime,
        points: Number(form.points) || 100,
        scores: {},
        submissions: {},
      },
    ]);
    setForm({ ...form, title: "", due: "", dueTime: "23:59" });
    setFormError("");
  };

  const deleteAssignment = (id) => {
    setAssignments(assignments.filter((a) => a.id !== id));
  };

  const submit = (id) => {
    const target = assignments.find((a) => a.id === id);
    if (!target) return;
    const t = dueAtOf(target);
    if (t !== null && Date.now() > t) {
      setNow(Date.now());
      return;
    }
    setAssignments(
      assignments.map((a) =>
        a.id === id
          ? { ...a, submissions: { ...(a.submissions || {}), [user.id]: Date.now() } }
          : a
      )
    );
  };

  const setScore = (assignmentId, studentId, value) => {
    setAssignments(
      assignments.map((a) => {
        if (a.id !== assignmentId) return a;
        const scores = { ...(a.scores || {}) };
        if (value === "") {
          delete scores[studentId];
        } else {
          scores[studentId] = Number(value);
        }
        return { ...a, scores };
      })
    );
  };

  return (
    <>
      <header className="nav">
        <Link href="/" className="logo">
          TaskMasters
        </Link>
        <div className="nav-right">
          <span className="badge badge-role">{user.role}</span>
          <button className="btn btn-outline" onClick={logout}>
            Log Out
          </button>
        </div>
      </header>

      <main className="container">
        <div className="welcome">
          <h2>Welcome, {user.name}</h2>
          <p className="muted">
            {isTeacher
              ? "Manage your classes, deadlines and student grades."
              : "See your subjects, deadlines and grades."}
          </p>
        </div>

        <div className="tabs">
          {["classes", "assignments", "grades"].map((t) => (
            <button
              key={t}
              className={tab === t ? "tab active" : "tab"}
              onClick={() => setTab(t)}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {tab === "classes" && isTeacher && (
          <section>
            <form className="card stack" onSubmit={addClass}>
              <h3>Add a class</h3>
              {classError && <div className="error">{classError}</div>}
              <input
                placeholder="Class name (e.g. Math 101)"
                value={classForm.name}
                onChange={(e) =>
                  setClassForm({ ...classForm, name: e.target.value })
                }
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
              <button className="btn" type="submit">
                Add Class
              </button>
            </form>

            {myClasses.length === 0 && (
              <p className="muted">No classes yet. Add your first class above.</p>
            )}

            <ul className="list">
              {myClasses.map((c) => (
                <li key={c.id}>
                  <span>
                    <strong>{c.name}</strong>
                    <span className="meta">
                      {formatSchedule(c)} · {(c.studentIds || []).length}{" "}
                      students
                    </span>
                  </span>
                  <button
                    className="link danger"
                    onClick={() => deleteClass(c.id)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "classes" && !isTeacher && (
          <section>
            <h3 className="section-title">My subjects</h3>
            {myClasses.length === 0 && (
              <p className="muted">You haven&apos;t joined any subjects yet.</p>
            )}
            <ul className="list">
              {myClasses.map((c) => (
                <li key={c.id}>
                  <span>
                    <strong>{c.name}</strong>
                    <span className="meta">
                      {c.teacherName || "Teacher"} · {formatSchedule(c)}
                    </span>
                  </span>
                  <button className="link danger" onClick={() => drop(c.id)}>
                    Drop
                  </button>
                </li>
              ))}
            </ul>

            <h3 className="section-title">Available classes</h3>
            {availableClasses.length === 0 && (
              <p className="muted">No other classes are available right now.</p>
            )}
            <ul className="list">
              {availableClasses.map((c) => (
                <li key={c.id}>
                  <span>
                    <strong>{c.name}</strong>
                    <span className="meta">
                      {c.teacherName || "Teacher"} · {formatSchedule(c)}
                    </span>
                  </span>
                  <button className="btn" onClick={() => enroll(c.id)}>
                    Join
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "assignments" && (
          <section>
            {isTeacher &&
              (myClasses.length === 0 ? (
                <p className="muted">Add a class first.</p>
              ) : (
                <form className="card stack" onSubmit={addAssignment}>
                  <h3>Add an assignment</h3>
                  {formError && <div className="error">{formError}</div>}
                  <select
                    value={form.classId || myClasses[0].id}
                    onChange={(e) =>
                      setForm({ ...form, classId: e.target.value })
                    }
                  >
                    {myClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Assignment title"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                  />
                  <div className="time-row">
                    <label className="field-inline">
                      Due date
                      <input
                        type="date"
                        value={form.due}
                        onChange={(e) =>
                          setForm({ ...form, due: e.target.value })
                        }
                      />
                    </label>
                    <label className="field-inline">
                      Due time
                      <input
                        type="time"
                        value={form.dueTime}
                        onChange={(e) =>
                          setForm({ ...form, dueTime: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <label className="field-inline">
                    Points
                    <input
                      type="number"
                      min="1"
                      className="small"
                      value={form.points}
                      onChange={(e) =>
                        setForm({ ...form, points: e.target.value })
                      }
                    />
                  </label>
                  <button className="btn" type="submit">
                    Add Assignment
                  </button>
                </form>
              ))}

            {myAssignments.length === 0 && (
              <p className="muted">No assignments yet.</p>
            )}

            <ul className="list">
              {myAssignments.map((a) => {
                const expired = isExpired(a);
                const score = scoreOf(a, user.id);
                const submitted = (a.submissions || {})[user.id];
                return (
                  <li key={a.id} className={expired ? "expired" : ""}>
                    <span>
                      <strong>{a.title}</strong>
                      <span className="muted">
                        {" "}
                        · {getClassName(a.classId)} · {a.points} pts
                      </span>
                      <span className="meta">Due {dueLabel(a)}</span>
                    </span>

                    {isTeacher ? (
                      <span className="right">
                        <span
                          className={
                            expired ? "badge badge-expired" : "badge badge-soft"
                          }
                        >
                          {timeLeft(a)}
                        </span>
                        <span className="muted">{submissionStats(a)}</span>
                        <button
                          className="link danger"
                          onClick={() => deleteAssignment(a.id)}
                        >
                          Delete
                        </button>
                      </span>
                    ) : (
                      <span className="right">
                        {score !== null && (
                          <span className="badge">
                            {score} / {a.points}
                          </span>
                        )}
                        {submitted ? (
                          <span className="badge badge-ok">Submitted</span>
                        ) : expired ? (
                          <span className="badge badge-expired">Expired</span>
                        ) : (
                          <>
                            <span className="badge badge-soft">
                              {timeLeft(a)}
                            </span>
                            <button className="btn" onClick={() => submit(a.id)}>
                              Mark as done
                            </button>
                          </>
                        )}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {tab === "grades" && (
          <section>
            {myClasses.length === 0 && (
              <p className="muted">No classes yet.</p>
            )}

            {myClasses.map((c) => {
              const items = assignments.filter((a) => a.classId === c.id);

              if (!isTeacher) {
                const pct = percentFor(c.id, user.id);
                return (
                  <div className="card" key={c.id}>
                    <div className="between">
                      <h3>{c.name}</h3>
                      <span className="badge">
                        {pct === null ? "No grades" : `${pct}%`}
                      </span>
                    </div>
                    {items.length === 0 && (
                      <p className="muted">No assignments.</p>
                    )}
                    {items.map((a) => {
                      const s = scoreOf(a, user.id);
                      return (
                        <div className="between grade-row" key={a.id}>
                          <span>
                            {a.title}
                            <span className="muted">
                              {" "}
                              · {statusFor(a, user.id)}
                            </span>
                          </span>
                          <span className="muted">
                            {s === null ? "—" : s} / {a.points}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              }

              const enrolled = users.filter(
                (u) => u.role === "student" && (c.studentIds || []).includes(u.id)
              );

              return (
                <div className="card" key={c.id}>
                  <h3>{c.name}</h3>
                  {items.length === 0 && (
                    <p className="muted">No assignments in this class.</p>
                  )}
                  {items.map((a) => (
                    <div className="grade-block" key={a.id}>
                      <div className="between">
                        <strong>{a.title}</strong>
                        <span className="muted">
                          {a.points} pts · {timeLeft(a)}
                        </span>
                      </div>
                      {enrolled.length === 0 ? (
                        <p className="muted">No students enrolled yet.</p>
                      ) : (
                        enrolled.map((s) => (
                          <div className="between grade-row" key={s.id}>
                            <span>
                              {s.name}
                              <span className="muted">
                                {" "}
                                · {statusFor(a, s.id)}
                              </span>
                            </span>
                            <span>
                              <input
                                type="number"
                                min="0"
                                max={a.points}
                                className="small"
                                placeholder="—"
                                value={scoreOf(a, s.id) ?? ""}
                                onChange={(e) =>
                                  setScore(a.id, s.id, e.target.value)
                                }
                              />{" "}
                              / {a.points}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </section>
        )}
      </main>
    </>
  );
}