import { Spinner } from "@/components/ui/spinner";

/** The one full-screen loading state used by lazy pages and route guards. */
export function FullScreenLoader({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
      <Spinner />
      {label && <p className="text-sm text-muted-foreground">{label}</p>}
    </div>
  );
}

export default FullScreenLoader;
