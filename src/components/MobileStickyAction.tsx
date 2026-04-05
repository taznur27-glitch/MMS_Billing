import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function MobileStickyAction({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-16 z-20 border-t border-border bg-background/95 px-4 py-3 backdrop-blur supports-[padding:max(0px)]:pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}
