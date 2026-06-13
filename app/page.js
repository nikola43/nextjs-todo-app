"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "todos";
const FILTERS = ["all", "active", "completed"];

export default function Home() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");
  const [loaded, setLoaded] = useState(false);

  // Load todos from localStorage once on mount.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setTodos(JSON.parse(saved));
    } catch {
      // ignore malformed storage
    }
    setLoaded(true);
  }, []);

  // Persist whenever todos change (but not before the initial load).
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }, [todos, loaded]);

  function addTodo(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setTodos((prev) => [
      { id: Date.now(), text: value, completed: false },
      ...prev,
    ]);
    setText("");
  }

  function toggle(id) {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }

  function remove(id) {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  function clearCompleted() {
    setTodos((prev) => prev.filter((t) => !t.completed));
  }

  const visible = todos.filter((t) =>
    filter === "active" ? !t.completed : filter === "completed" ? t.completed : true
  );
  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <main className="container">
      <div className="page-head">
        <h1 className="title">Todos</h1>
        <Link href="/admin" className="nav-link">
          Admin Files →
        </Link>
      </div>

      <form className="add-form" onSubmit={addTodo}>
        <input
          className="add-input"
          type="text"
          placeholder="What needs to be done?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="New todo"
        />
        <button className="add-btn" type="submit">
          Add
        </button>
      </form>

      <div className="filters">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`filter-btn ${filter === f ? "active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="todo-list">
        {visible.length === 0 && (
          <li className="empty">
            {filter === "all" ? "No todos yet — add one above!" : `No ${filter} todos.`}
          </li>
        )}
        {visible.map((t) => (
          <li key={t.id} className={`todo-item ${t.completed ? "completed" : ""}`}>
            <label className="todo-label">
              <input
                type="checkbox"
                checked={t.completed}
                onChange={() => toggle(t.id)}
              />
              <span className="todo-text">{t.text}</span>
            </label>
            <button
              className="delete-btn"
              onClick={() => remove(t.id)}
              aria-label="Delete todo"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <footer className="footer">
        <span>{remaining} item{remaining === 1 ? "" : "s"} left</span>
        <button className="clear-btn" onClick={clearCompleted}>
          Clear completed
        </button>
      </footer>
    </main>
  );
}
