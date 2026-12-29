"use client";

import { useState } from "react";
import { useCancelRequest } from "@/hooks/use-requests";
import { useSession } from "@/hooks/use-session";
import { isRefusal } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/constants";
import type { ServiceRequest } from "@/shared/contracts";
import { Button } from "./ui/button";
import { Modal, ModalClose } from "./ui/dialog";
import { Hint, Notice } from "./ui/text";

/**
 * Hiding the button from viewers is only for clarity: the API refuses them too. The dialog closes by
 * itself when the request stops being pending, and the message below explains why.
 */
export function CancelRequest({ request }: { request: ServiceRequest }) {
  const role = useSession().data?.user.role;
  const cancel = useCancelRequest(request.id);
  const [open, setOpen] = useState(false);
  const pending = request.status === "pending";
  const tooLate = isRefusal(cancel.error, "wrong_status");

  if (!role) return null; // the account is still loading
  if (role !== "admin") return pending ? <Hint>Only an {ROLE_LABEL.admin} can cancel this request.</Hint> : null;
  if (!pending || tooLate) {
    if (cancel.isSuccess) return <Notice>Request cancelled.</Notice>;
    return tooLate ? <Notice tone="warning">Not cancelled. {cancel.error?.message}</Notice> : null;
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (cancel.isPending) return;
        cancel.reset();
        setOpen(next);
      }}
      trigger={<Button variant="danger">Cancel request</Button>}
      title={`Cancel ${request.id}?`}
      description={`${request.customer} will not be served, and the request cannot be reopened.`}
    >
      {cancel.error && <Notice tone="error">{cancel.error.message}</Notice>}
      <div className="flex flex-wrap justify-end gap-3">
        <ModalClose><Button disabled={cancel.isPending}>Keep request</Button></ModalClose>
        <Button variant="danger" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
          {cancel.isPending ? "Cancelling…" : cancel.error ? "Try again" : "Yes, cancel it"}
        </Button>
      </div>
    </Modal>
  );
}
