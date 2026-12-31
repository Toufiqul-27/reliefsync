import { useEffect, useId, useRef, useState } from "react";
import { roles } from "./access.js";
import { client } from "./useRemote.js";

export function Dialog({ title, drawer, onClose, children, busy }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={drawer ? "staff-dialog drawer" : "staff-dialog"}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="sectionhead">
        <h2 id={titleId}>{title}</h2>
        <button className="quiet" disabled={busy} onClick={onClose}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Confirmation({
  route,
  row,
  action,
  session,
  onClose,
  onCommit,
  onDenied,
  onFailure,
  expired,
}) {
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const requestId = useRef(null);
  const needsValue = [
    "Assign role",
    "Change value",
    "Issue announcement",
  ].includes(action);
  async function submit(event) {
    event.preventDefault();
    if (
      busy ||
      failure ||
      expired ||
      route.preview ||
      !reason.trim() ||
      (needsValue && !value.trim())
    )
      return;
    setBusy(true);
    try {
      requestId.current ??= crypto.randomUUID();
      await client.act(
        route,
        row,
        action,
        value.trim(),
        reason,
        session,
        requestId.current,
      );
      onCommit();
    } catch (error) {
      if ([401, 403].includes(error.status)) onDenied(error);
      else {
        setFailure(error);
        onFailure();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title={action} busy={busy} onClose={onClose}>
      <p>
        Review the change to <b>{row.id}</b>. Your reason will be recorded in
        the audit history.
      </p>
      <form onSubmit={submit}>
        <div className="fields">
          {action === "Assign role" && (
            <label>
              New role
              <select
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              >
                <option value="">Select role</option>
                {roles
                  .filter((role) => role !== row.Role)
                  .map((role) => (
                    <option key={role}>{role}</option>
                  ))}
              </select>
            </label>
          )}
          {needsValue && action !== "Assign role" && (
            <label>
              {action === "Issue announcement" ? "Announcement" : "New value"}
              <input
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
          )}
          <label>
            Reason or resolution notes
            <textarea
              required
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        </div>
        {route.preview && <p>Development preview. Submission is disabled.</p>}
        {expired && (
          <p role="status">
            This record is stale. Close and refresh before submitting.
          </p>
        )}
        {failure && (
          <p role="alert">
            {failure.message} Close this dialog and refresh the queue.
          </p>
        )}
        <button
          disabled={
            busy ||
            !!failure ||
            expired ||
            route.preview ||
            !reason.trim() ||
            (needsValue && !value.trim())
          }
        >
          {busy ? "Submitting…" : "Confirm change"}
        </button>
      </form>
    </Dialog>
  );
}
