"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { useCancelRequest } from "@/hooks/use-requests";
import { useSession } from "@/hooks/use-session";
import { ApiError } from "@/lib/api";
import type { ServiceRequest } from "@/shared/contracts";
import { Button } from "./ui";

/**
 * Hiding the button from viewers is only for clarity: the API refuses them too. The dialog closes by
 * itself when the request stops being pending, and the message below explains why.
 */
export function CancelRequest({ request }: { request: ServiceRequest }) {
  const role = useSession().data?.user.role;
  const cancel = useCancelRequest(request.id);
  const [open, setOpen] = useState(false);
  const pending = request.status === "pending";
  const tooLate = cancel.error instanceof ApiError && cancel.error.status === 409;

  if (role !== "admin") return pending ? <p className="text-sm text-muted">Only an Operations Admin can cancel this request.</p> : null;
  if (!pending || tooLate) {
    if (cancel.isSuccess) return <p role="status" className="text-sm">Request cancelled.</p>;
    return tooLate ? <p role="alert" className="text-sm">Not cancelled. {cancel.error?.message}</p> : null;
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (cancel.isPending) return;
        cancel.reset();
        setOpen(next);
      }}
    >
      <Dialog.Trigger asChild><Button variant="danger">Cancel request</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-10 bg-ink/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-10 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-lg bg-white p-6">
          <Dialog.Title className="text-lg font-semibold">Cancel {request.id}?</Dialog.Title>
          <Dialog.Description className="text-sm">
            {request.customer} will not be served, and the request cannot be reopened.
          </Dialog.Description>
          {cancel.error && <p role="alert" className="text-sm text-danger">{cancel.error.message}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <Dialog.Close asChild><Button disabled={cancel.isPending}>Keep request</Button></Dialog.Close>
            <Button variant="danger" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              {cancel.isPending ? "Cancelling…" : cancel.error ? "Try again" : "Yes, cancel it"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
