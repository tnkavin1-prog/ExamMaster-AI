import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function ComingSoon({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      </div>
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Construction className="h-7 w-7" />
          </span>
          <p className="text-lg font-semibold">Arriving in {phase}</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {description ??
              "This area is part of the roadmap and will be fully implemented in an upcoming phase."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
