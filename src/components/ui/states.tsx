import { Button } from "./button";
import { Hint } from "./text";

export function LoadingState({ label, className = "h-40" }: { label: string; className?: string }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-2 text-sm text-muted ${className}`}>
      {/* Only the dot fades. Fading the words would make them too faint to read. */}
      <span aria-hidden className="size-2 animate-pulse rounded-full bg-accent" />
      {label}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="space-y-3 px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children}
    </div>
  );
}

export function ErrorState({ title, message, action = "Try again", onRetry }: { title: string; message: string; action?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="space-y-3 px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      <Hint>{message}</Hint>
      {onRetry && <Button onClick={onRetry}>{action}</Button>}
    </div>
  );
}
