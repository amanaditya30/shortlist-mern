import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Search,
  BriefcaseBusiness,
  MessagesSquare,
  Trophy,
  Send,
  Pencil,
  Trash2,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { request } from "./api";
import { stages } from "../stages";
import "./style.css";

function Editor({ row, close, save, busy, error }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <header>
          <h2>{row._id ? "Edit" : "Add"} application</h2>
          <button
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="Cancel"
          >
            <X />
          </button>
        </header>
        {["company", "role"].map((key) => (
          <label key={key}>
            {key}
            <input
              name={key}
              defaultValue={row[key]}
              maxLength={90}
              required
              pattern=".*\S.*"
            />
          </label>
        ))}
        <label>
          Stage
          <select name="stage" defaultValue={row.stage}>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Applied on
          <input
            type="date"
            name="applied"
            required
            defaultValue={row.applied}
          />
        </label>
        <label>
          Notes
          <textarea
            name="notes"
            maxLength={1000}
            defaultValue={row.notes}
            placeholder="Next steps, contacts or reminders"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          {busy ? "Saving…" : "Save application"}
        </button>
      </form>
    </dialog>
  );
}

function App() {
  const [rows, setRows] = useState(null),
    [query, setQuery] = useState(""),
    [stage, setStage] = useState("All stages");
  const [editor, setEditor] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(task) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function load() {
    run(async () => setRows(await request()));
  }
  useEffect(load, []);
  function edit(row) {
    setError("");
    setEditor(row);
  }
  function save(data) {
    run(async () => {
      const result = await request(
        editor._id ? "PUT" : "POST",
        editor._id,
        data,
      );
      setRows(
        [result, ...rows.filter((r) => r._id !== result._id)].sort(
          (a, b) =>
            b.applied.localeCompare(a.applied) || b._id.localeCompare(a._id),
        ),
      );
      setQuery("");
      setStage("All stages");
      edit(null);
    });
  }
  function remove(row) {
    if (window.confirm("Delete " + row.role + " at " + row.company + "?"))
      run(async () => {
        await request("DELETE", row._id);
        setRows(rows.filter((r) => r._id !== row._id));
      });
  }
  const shown = rows?.filter(
    (r) =>
      (stage === "All stages" || stage === r.stage) &&
      (r.company + " " + r.role)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <nav>
        <header>
          <strong>
            <b>
              <Layers />
            </b>
            Shortlist
          </strong>
          <span>Personal workspace</span>
        </header>
      </nav>
      <main>
        <header>
          <h1>Applications</h1>
          <button
            className="primary"
            disabled={!rows || busy}
            onClick={() =>
              edit({ applied: new Date().toLocaleDateString("sv-SE") })
            }
          >
            <Plus /> Add application
          </button>
        </header>
        {error && !editor && (
          <p role="alert">
            {error} <button onClick={load}>Reload</button>
          </p>
        )}
        {!rows ? (
          !error && <p>Loading applications…</p>
        ) : (
          <>
            <section>
              {["Total applications", "Applied", "Interview", "Offer"].map(
                (s, i) => {
                  const Icon = [
                    BriefcaseBusiness,
                    Send,
                    MessagesSquare,
                    Trophy,
                  ][i];
                  return (
                    <article key={s}>
                      <b className={"tone" + i}>
                        <Icon />
                      </b>
                      <div>
                        {s}
                        <strong>
                          {i
                            ? rows.filter((r) => r.stage === s).length
                            : rows.length}
                        </strong>
                      </div>
                    </article>
                  );
                },
              )}
            </section>
            <div className="panel">
              <header>
                <div className="field">
                  <Search />
                  <input
                    type="search"
                    aria-label="Search"
                    placeholder="Search company or role"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="field">
                  <SlidersHorizontal />
                  <select
                    aria-label="Filter by stage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                  >
                    {["All stages", ...stages].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </header>
              <div className="grid titles">
                <span>Company</span>
                <span>Role</span>
                <span>Stage</span>
                <span>Applied on</span>
                <span>Actions</span>
              </div>
              {shown.map((r) => (
                <div key={r._id} className="grid row">
                  <strong>
                    <b className={"tone" + (r.company.charCodeAt(0) % 5)}>
                      {r.company[0].toUpperCase()}
                    </b>
                    {r.company}
                  </strong>
                  <span>{r.role}</span>
                  <span className={"pill tone" + (1 + stages.indexOf(r.stage))}>
                    {r.stage}
                  </span>
                  <time>
                    {new Date(r.applied + "T00:00:00").toLocaleDateString(
                      "en-US",
                      { month: "short", day: "numeric", year: "numeric" },
                    )}
                  </time>
                  <div>
                    <button
                      disabled={busy}
                      aria-label={"Edit " + r.company}
                      onClick={() => edit(r)}
                    >
                      <Pencil />
                    </button>
                    <button
                      disabled={busy}
                      aria-label={"Delete " + r.company}
                      onClick={() => remove(r)}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
              ))}
              {!shown.length && (
                <center>
                  {rows.length
                    ? "No matches. Try another search or stage."
                    : "Add your first application to start tracking."}
                </center>
              )}
              <footer>
                Showing {shown.length} of {rows.length} applications
              </footer>
            </div>
          </>
        )}
        {editor && (
          <Editor
            row={editor}
            busy={busy}
            save={save}
            close={() => edit(null)}
            error={error}
          />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
