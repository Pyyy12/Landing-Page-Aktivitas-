"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { ActionProgress } from "./action-progress";

export function SignOutButton() {
  const { pending } = useFormStatus();

  return (
    <>
      <button
        className="dashboard-control dashboard-signout"
        type="submit"
        aria-label={pending ? "Sedang keluar" : "Keluar"}
        title="Keluar"
        disabled={pending}
      >
        <LogOut size={17} aria-hidden="true" />
      </button>

      <ActionProgress
        pending={pending}
        title="Sedang keluar…"
        description="Kamu akan kembali ke halaman masuk."
      />
    </>
  );
}