"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

function formatSize(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatDate(d) {
  try {
    return new Date(d).toLocaleString();
  } catch {
    return "";
  }
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
const VIEWABLE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif|pdf|txt|md|json|csv)$/i;

function icon(name) {
  if (IMAGE_EXT.test(name)) return "🖼️";
  if (/\.pdf$/i.test(name)) return "📕";
  if (/\.(docx?|odt|rtf)$/i.test(name)) return "📄";
  if (/\.(xlsx?|csv|ods)$/i.test(name)) return "📊";
  if (/\.(pptx?|odp)$/i.test(name)) return "📽️";
  if (/\.(zip|tar|gz|rar|7z)$/i.test(name)) return "🗜️";
  if (/\.(mp4|mov|avi|mkv|webm)$/i.test(name)) return "🎬";
  if (/\.(mp3|wav|flac|ogg)$/i.test(name)) return "🎵";
  return "📁";
}

// ── Login gate ───────────────────────────────────────────────
function LoginForm({ onSuccess }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Login failed");
      }
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container">
      <h1 className="title">Admin sign in</h1>
      <form className="login-form" onSubmit={submit}>
        <input
          className="add-input"
          type="password"
          placeholder="Admin password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          aria-label="Admin password"
        />
        <button className="add-btn" type="submit" disabled={busy}>
          {busy ? "…" : "Sign in"}
        </button>
      </form>
      {error && <p className="error-banner">⚠️ {error}</p>}
      <p className="hint" style={{ textAlign: "center", marginTop: "1rem" }}>
        Company file storage — authorized staff only.
      </p>
    </main>
  );
}

// ── File manager ─────────────────────────────────────────────
function FileManager({ onLogout }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const inputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/files", { cache: "no-store" });
      if (res.status === 401) return onLogout();
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setFiles(data.files);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    load();
  }, [load]);

  const upload = useCallback(
    (fileList) => {
      const items = Array.from(fileList || []);
      if (items.length === 0) return;

      setError("");
      setUploading(true);
      setProgress(0);

      const form = new FormData();
      items.forEach((f) => form.append("file", f));
      if (note.trim()) form.append("note", note.trim());

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/files");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        setUploading(false);
        setProgress(0);
        if (xhr.status === 401) return onLogout();
        if (xhr.status >= 200 && xhr.status < 300) {
          setNote("");
          load();
        } else {
          try {
            setError(JSON.parse(xhr.responseText).error || "Upload failed");
          } catch {
            setError("Upload failed");
          }
        }
      };
      xhr.onerror = () => {
        setUploading(false);
        setProgress(0);
        setError("Network error during upload");
      };
      xhr.send(form);
    },
    [note, load, onLogout]
  );

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    upload(e.dataTransfer.files);
  }

  async function remove(key, name) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/files?key=${encodeURIComponent(key)}`, {
        method: "DELETE",
      });
      if (res.status === 401) return onLogout();
      if (!res.ok) throw new Error("Delete failed");
      setFiles((prev) => prev.filter((f) => f.key !== key));
    } catch (e) {
      setError(e.message);
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
    onLogout();
  }

  const totalSize = files.reduce((s, f) => s + (f.size || 0), 0);

  return (
    <main className="container container-wide">
      <div className="page-head">
        <h1 className="title">Company Files · Admin</h1>
        <div className="head-actions">
          <Link href="/" className="nav-link">
            Todos
          </Link>
          <button className="nav-link as-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>

      <textarea
        className="note-input"
        placeholder="Prompt / note for these files (optional) — e.g. 'Q2 finance reports for the board'"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        disabled={uploading}
      />

      <div
        className={`dropzone ${dragging ? "dragging" : ""} ${
          uploading ? "busy" : ""
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
        {uploading ? (
          <>
            <div className="upload-icon">⏳</div>
            <p>Uploading… {progress}%</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </>
        ) : (
          <>
            <div className="upload-icon">⬆️</div>
            <p>
              <strong>Drop files here</strong> or click to browse
            </p>
            <p className="hint">Documents, images, anything — up to 50 MB each</p>
          </>
        )}
      </div>

      {error && <p className="error-banner">⚠️ {error}</p>}

      <div className="files-head">
        <span>
          {files.length} file{files.length === 1 ? "" : "s"} · {formatSize(totalSize)}
        </span>
        <button className="clear-btn" onClick={load} disabled={loading}>
          ↻ Refresh
        </button>
      </div>

      <ul className="file-list">
        {loading && files.length === 0 && <li className="empty">Loading…</li>}
        {!loading && files.length === 0 && (
          <li className="empty">No files yet — upload one above!</li>
        )}
        {files.map((f) => (
          <li key={f.key} className="file-item">
            <span className="file-icon">{icon(f.name)}</span>
            <div className="file-meta">
              <a
                className="file-name"
                href={`/api/files/download?key=${encodeURIComponent(f.key)}${
                  VIEWABLE_EXT.test(f.name) ? "&inline=1" : ""
                }`}
                target="_blank"
                rel="noreferrer"
                title={f.name}
              >
                {f.name}
              </a>
              {f.note && <span className="file-note">“{f.note}”</span>}
              <span className="file-sub">
                {formatSize(f.size)} · {formatDate(f.lastModified)}
              </span>
            </div>
            <div className="file-actions">
              <a
                className="icon-btn"
                href={`/api/files/download?key=${encodeURIComponent(f.key)}`}
                title="Download"
              >
                ⬇️
              </a>
              <button
                className="icon-btn"
                onClick={() => remove(f.key, f.name)}
                title="Delete"
                aria-label="Delete file"
              >
                🗑️
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

// ── Page shell: decides login vs. manager ────────────────────
export default function AdminPage() {
  const [authed, setAuthed] = useState(null); // null = checking

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", { cache: "no-store" });
      const data = await res.json();
      setAuthed(!!data.authenticated);
    } catch {
      setAuthed(false);
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (authed === null) {
    return (
      <main className="container">
        <p className="empty">Loading…</p>
      </main>
    );
  }

  return authed ? (
    <FileManager onLogout={() => setAuthed(false)} />
  ) : (
    <LoginForm onSuccess={() => setAuthed(true)} />
  );
}
