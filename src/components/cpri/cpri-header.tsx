import Link from "next/link";
import { ChevronRight, Zap, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function CpriHeader({
  title,
  description,
  crumb,
  action,
}: {
  title: string;
  description?: string;
  crumb?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="mb-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </div>
        {crumb && (
          <div className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Link href="/cpri-ga" className="hover:text-primary">
              CPRI GA
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-foreground/70">{crumb}</span>
          </div>
        )}
        <h1 className={cn("flex items-center gap-2 text-2xl font-bold tracking-tight")}>
          <Zap className="h-5 w-5 text-primary" />
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}