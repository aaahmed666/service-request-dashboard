import { Button } from "./ui";

export function LoadingState({ label, className = "h-40" }: { label: string; className?: string }) {
  return (
    <div role="status" className={`grid animate-pulse place-items-center text-sm text-muted ${className}`}>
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

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="space-y-3 px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted">{message}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}
