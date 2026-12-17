import { useEffect, useId, useRef } from "react";
import { useBlocker } from "react-router-dom";

export default function UnsavedChanges({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (blocker.state === "blocked" && !dialog.current?.open)
      dialog.current?.showModal();
    else if (blocker.state !== "blocked") dialog.current?.close();
  }, [blocker.state]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      className="admin-confirm-dialog admin-console"
      onCancel={(event) => {
        event.preventDefault();
        if (blocker.state === "blocked") blocker.reset();
      }}
    >
      <div className="p-7">
        <h2 id={id}>Discard your unsaved changes?</h2>
        {blocker.state === "blocked" && (
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="admin-button"
              onClick={() => blocker.reset()}
            >
              Keep editing
            </button>
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => blocker.proceed()}
            >
              Discard and leave
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
