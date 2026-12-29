import type { ReactNode } from "react";

/** A short page with one message, outside the signed-in frame. */
export const MessagePage = ({ children }: { children: ReactNode }) => <main className="mx-auto max-w-lg space-y-3 p-8">{children}</main>;
