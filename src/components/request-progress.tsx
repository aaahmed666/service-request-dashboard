import { CANCELLED_STEPS, NORMAL_STEPS, REQUEST_STATUS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { ServiceRequest } from "@/shared/contracts";
import { CheckIcon, CloseIcon } from "./ui/icons";
import { Step, Stepper } from "./ui/stepper";

/** Only the first and the current step have a known time, because the API keeps no history of the steps between. */
export function RequestProgress({ request }: { request: ServiceRequest }) {
  const steps = request.status === "cancelled" ? CANCELLED_STEPS : NORMAL_STEPS;
  const current = steps.indexOf(request.status);

  return (
    <Stepper label="Progress">
      {steps.map((status, index) => {
        const state = index < current ? "done" : index === current ? "current" : "next";
        const time = index === 0 ? request.createdAt : state === "current" ? request.updatedAt : undefined;
        const finished = state === "done" || status === "completed";
        return (
          <Step
            key={status}
            {...REQUEST_STATUS[status]}
            state={state}
            first={index === 0}
            detail={time ? formatDateTime(time) : state === "done" ? "Done" : "Not yet"}
            icon={status === "cancelled" ? <CloseIcon /> : finished ? <CheckIcon /> : undefined}
          />
        );
      })}
    </Stepper>
  );
}
