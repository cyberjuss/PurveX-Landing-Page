"use client";

import { useCallback, useEffect, useState } from "react";
import { academyFetch } from "@/lib/academy-client";

type Issue = {
  id: string;
  n: number;
  slug: string;
  subject: string;
  preview: string;
  body_md: string;
  status: "draft" | "approved" | "sent";
  model: string | null;
  updated_at: string;
  sent_at: string | null;
};

export function NewsletterReview() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [subscribers, setSubscribers] = useState(0);
  const [load, setLoad] = useState<"loading" | "ok" | "forbidden" | "error">("loading");
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await academyFetch("/academy/api/admin/newsletter");
      if (res.status === 403) return setLoad("forbidden");
      if (!res.ok) return setLoad("error");
      const data = (await res.json()) as { issues: Issue[]; subscribers?: number };
      setIssues(data.issues);
      setSubscribers(data.subscribers ?? 0);
      setLoad("ok");
    } catch {
      setLoad("error");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (load === "loading") return <p className="nl-note">Loading…</p>;
  if (load === "forbidden") return <p className="nl-note">Admins only.</p>;
  if (load === "error") return <p className="nl-note">Couldn&apos;t load issues. Try again.</p>;

  return (
    <div className="nl">
      <header className="nl__head">
        <h1>The Shift — issues</h1>
        <p>Drafts land here from the generator. Edit, mark approved, then send. {subscribers} confirmed subscriber{subscribers === 1 ? "" : "s"}.</p>
      </header>
      {issues.length === 0 ? (
        <p className="nl-note">No issues yet. Run <code>npm run newsletter:draft</code> to create one.</p>
      ) : (
        <ul className="nl__list">
          {issues.map((it) => (
            <IssueRow key={it.id} issue={it} subscribers={subscribers} open={openId === it.id} onToggle={() => setOpenId(openId === it.id ? null : it.id)} onSaved={refresh} />
          ))}
        </ul>
      )}
      <style>{CSS}</style>
    </div>
  );
}

function IssueRow({ issue, subscribers, open, onToggle, onSaved }: { issue: Issue; subscribers: number; open: boolean; onToggle: () => void; onSaved: () => void }) {
  const [subject, setSubject] = useState(issue.subject);
  const [preview, setPreview] = useState(issue.preview);
  const [body, setBody] = useState(issue.body_md);
  const [busy, setBusy] = useState<"" | "saving" | "approving" | "sending">("");
  const [err, setErr] = useState<string | null>(null);
  const [confirmSend, setConfirmSend] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const dirty = subject !== issue.subject || preview !== issue.preview || body !== issue.body_md;

  const send = useCallback(async () => {
    setBusy("sending");
    setErr(null);
    setNote(null);
    try {
      const res = await academyFetch("/academy/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: issue.id, action: "send" }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string; sent?: number; total?: number; failed?: number };
      if (!res.ok) {
        setErr(d.error || "Send failed.");
        return;
      }
      setNote(`Sent to ${d.sent} of ${d.total}${d.failed ? `, ${d.failed} failed` : ""}.`);
      setConfirmSend(false);
      onSaved();
    } catch {
      setErr("Send failed.");
    } finally {
      setBusy("");
    }
  }, [issue.id, onSaved]);

  const save = useCallback(
    async (status?: "approved" | "draft") => {
      setBusy(status === "approved" ? "approving" : "saving");
      setErr(null);
      try {
        const res = await academyFetch("/academy/api/admin/newsletter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: issue.id, subject, preview, body_md: body, ...(status ? { status } : {}) }),
        });
        if (!res.ok) {
          const d = (await res.json().catch(() => ({}))) as { error?: string };
          setErr(d.error || "Save failed.");
          return;
        }
        onSaved();
      } catch {
        setErr("Save failed.");
      } finally {
        setBusy("");
      }
    },
    [issue.id, subject, preview, body, onSaved],
  );

  return (
    <li className={`nl__item${open ? " is-open" : ""}`}>
      <button type="button" className="nl__row" onClick={onToggle} aria-expanded={open}>
        <span className="nl__n">#{issue.n}</span>
        <span className="nl__subj">{issue.subject || <em>untitled</em>}</span>
        <span className={`nl__status nl__status--${issue.status}`}>{issue.status}</span>
      </button>
      {open && (
        <div className="nl__edit">
          <label>Subject<input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
          <label>Preview<input value={preview} onChange={(e) => setPreview(e.target.value)} /></label>
          <label>Body (Markdown)<textarea rows={16} value={body} onChange={(e) => setBody(e.target.value)} /></label>
          {err && <p className="nl__err">{err}</p>}
          {note && <p className="nl__ok">{note}</p>}
          <div className="nl__actions">
            <button type="button" onClick={() => save()} disabled={!dirty || !!busy}>{busy === "saving" ? "Saving…" : "Save"}</button>
            <button type="button" className="nl__approve" onClick={() => save("approved")} disabled={!!busy || issue.status === "approved"}>
              {busy === "approving" ? "Approving…" : issue.status === "approved" ? "Approved" : "Save & approve"}
            </button>
            {issue.status === "sent" ? (
              <span className="nl__sent">Sent{issue.sent_at ? ` ${new Date(issue.sent_at).toLocaleDateString()}` : ""}</span>
            ) : issue.status === "approved" && !confirmSend ? (
              <button type="button" className="nl__send" onClick={() => setConfirmSend(true)} disabled={!!busy || dirty}>Send to subscribers</button>
            ) : issue.status === "approved" && confirmSend ? (
              <span className="nl__confirm">
                Send to {subscribers}?
                <button type="button" className="nl__send" onClick={send} disabled={busy === "sending"}>{busy === "sending" ? "Sending…" : "Yes, send"}</button>
                <button type="button" onClick={() => setConfirmSend(false)} disabled={busy === "sending"}>Cancel</button>
              </span>
            ) : null}
            {issue.model && <span className="nl__model">drafted by {issue.model}</span>}
          </div>
        </div>
      )}
    </li>
  );
}

const CSS = `
.nl { max-width: 820px; margin: 0 auto; padding: 24px 20px 80px }
.nl__head h1 { margin: 0; font-size: 1.5rem; font-weight: 700 }
.nl__head p { margin: 8px 0 0; color: #64708a; font-size: .92rem }
.nl-note { max-width: 820px; margin: 40px auto; color: #64708a; text-align: center }
.nl__list { list-style: none; margin: 28px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px }
.nl__item { border: 1px solid #e6eaf2; background: #fff; border-radius: 10px; overflow: hidden }
.nl__item.is-open { border-color: #c7bfff }
.nl__row { display: flex; align-items: center; gap: 14px; width: 100%; padding: 14px 16px; background: none; border: 0; cursor: pointer; text-align: left; font: inherit }
.nl__n { font-family: ui-monospace, monospace; font-weight: 700; color: #5546e0; font-size: .85rem }
.nl__subj { flex: 1; font-weight: 600; color: #10192e }
.nl__status { font-family: ui-monospace, monospace; font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; padding: 3px 9px; border-radius: 999px }
.nl__status--draft { color: #64708a; background: #f1f3f8 }
.nl__status--approved { color: #16a34a; background: rgba(22,163,74,.1) }
.nl__status--sent { color: #5546e0; background: #eef0ff }
.nl__edit { padding: 4px 16px 18px; display: flex; flex-direction: column; gap: 12px; border-top: 1px solid #eef0f5 }
.nl__edit label { display: flex; flex-direction: column; gap: 6px; font-size: .78rem; font-weight: 600; color: #3f4a63 }
.nl__edit input, .nl__edit textarea { font: inherit; padding: 9px 11px; border: 1px solid #d6dcea; border-radius: 8px; color: #10192e; background: #fff }
.nl__edit textarea { font-family: ui-monospace, monospace; font-size: .86rem; line-height: 1.5; resize: vertical }
.nl__actions { display: flex; align-items: center; gap: 10px; margin-top: 2px }
.nl__actions button { padding: 9px 16px; border: 1px solid #d6dcea; background: #fff; border-radius: 8px; font-weight: 650; cursor: pointer }
.nl__actions button:disabled { opacity: .5; cursor: default }
.nl__approve { border-color: rgba(22,163,74,.4) !important; color: #16a34a }
.nl__model { margin-left: auto; font-size: .74rem; color: #8a95ac }
.nl__err { margin: 0; color: #e5484d; font-size: .85rem }
.nl__ok { margin: 0; color: #16a34a; font-size: .85rem; font-weight: 600 }
.nl__send { border-color: rgba(85,70,224,.4) !important; color: #5546e0; font-weight: 700 }
.nl__sent { font-size: .78rem; color: #5546e0; font-weight: 650 }
.nl__confirm { display: inline-flex; align-items: center; gap: 8px; font-size: .82rem; color: #3f4a63 }
`;
