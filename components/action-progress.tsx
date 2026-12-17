"use client";

import { useEffect, useId, useRef } from "react";

export function ActionProgress({
  pending,
  title,
  description,
}: {
  pending: boolean;
  title: string;
  description: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const popup = dialog.current;
    if (!popup) return;

    if (pending && !popup.open) popup.showModal();
    if (!pending && popup.open) popup.close();
  }, [pending]);

  return (
    <dialog
      ref={dialog}
      className="action-progress"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => event.preventDefault()}
    >
      <span className="action-progress-spinner" aria-hidden="true" />
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
    </dialog>
  );
}