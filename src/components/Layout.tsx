import { ReactNode, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CirclePlus,
  DollarSign,
  Ellipsis,
  LayoutDashboard,
  List,
  LogOut,
  Package,
  RotateCcw,
  Shield,
  Smartphone,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useInventory, getOldStockFlag } from "@/hooks/useData";
import { supabase } from "@/integrations/supabase/client";
import ThemeToggle from "@/components/ThemeToggle";
import { useIsMobile } from "@/hooks/use-mobile";

const desktopNavItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Inventory", icon: Package, path: "/inventory" },
  { label: "Sales", icon: DollarSign, path: "/sales" },
  { label: "Returns", icon: RotateCcw, path: "/returns" },
  { label: "Parties", icon: Users, path: "/parties" },
  { label: "Transactions", icon: List, path: "/transactions" },
  { label: "Admin", icon: Shield, path: "/admin" },
];

const mobileNavItems = [
  { label: "Home", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Inventory", icon: Package, path: "/inventory" },
  { label: "Sell", icon: CirclePlus, path: "/sales", primary: true },
  { label: "Parties", icon: Users, path: "/parties" },
];

const moreNavItems = [
  { label: "Returns", icon: RotateCcw, path: "/returns" },
  { label: "Transactions", icon: List, path: "/transactions" },
  { label: "Admin", icon: Shield, path: "/admin" },
];

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/inventory": "Inventory",
  "/inventory/add": "Add Phone",
  "/sales": "Sales",
  "/returns": "Returns",
  "/parties": "Parties",
  "/transactions": "Transactions",
  "/admin": "Admin Panel",
};

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isMobile = useIsMobile();
  const [moreOpen, setMoreOpen] = useState(false);
  const currentPath = location.pathname;
  const { data: inventory = [] } = useInventory();
  const pageTitle = pageTitles[currentPath] || "MobileShop Manager";
  const oldStockCount = inventory.filter((i) => getOldStockFlag(i).type === "old").length;

  const headerAction = useMemo(() => {
    if (currentPath === "/dashboard") return { label: "Sell", path: "/sales" };
    if (currentPath === "/inventory") return { label: "Add", path: "/inventory/add" };
    if (currentPath === "/returns") return { label: "Record", path: "/returns" };
    if (currentPath === "/parties") return { label: "Add", path: "/parties" };
    return null;
  }, [currentPath]);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 hidden w-60 border-r border-border bg-card lg:flex lg:flex-col">
        <div className="flex items-center gap-3 border-b border-border px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Smartphone className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">MobileShop Manager</p>
            <p className="text-xs text-muted-foreground">Daily store operations</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {desktopNavItems.map((item) => {
            const active =
              currentPath === item.path ||
              (item.path === "/inventory" && currentPath.startsWith("/inventory"));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-3 border-t border-border p-3">
          <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2">
            <span className="text-sm font-medium">Theme</span>
            <ThemeToggle />
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:ml-60">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between px-4 lg:h-16 lg:px-6">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-foreground">{pageTitle}</p>
              {isMobile && oldStockCount > 0 && (
                <p className="text-[11px] text-muted-foreground">{oldStockCount} old stock alerts</p>
              )}
            </div>
            {headerAction ? (
              <Button asChild size="sm" className="rounded-full px-4 lg:hidden">
                <Link to={headerAction.path}>{headerAction.label}</Link>
              </Button>
            ) : (
              <div className="hidden lg:block" />
            )}
          </div>
        </header>

        <main className={`flex-1 px-4 py-4 lg:px-6 lg:py-6 ${isMobile ? "mobile-safe-bottom" : ""}`}>
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-2 py-2 backdrop-blur supports-[padding:max(0px)]:pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="grid grid-cols-5 items-end gap-1">
          {mobileNavItems.map((item) => {
            const active =
              currentPath === item.path ||
              (item.path === "/inventory" && currentPath.startsWith("/inventory"));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[10px] font-semibold transition-colors ${
                  item.primary
                    ? "mx-1 -mt-5 rounded-full bg-primary px-3 py-3 text-primary-foreground shadow-lg"
                    : active
                      ? "text-primary"
                      : "text-muted-foreground"
                }`}
              >
                <item.icon className={item.primary ? "h-5 w-5" : "h-[18px] w-[18px]"} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[10px] font-semibold text-muted-foreground">
                <Ellipsis className="h-[18px] w-[18px]" />
                <span>More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl px-0">
              <SheetHeader className="px-4 text-left">
                <SheetTitle>More actions</SheetTitle>
              </SheetHeader>
              <div className="space-y-6 px-4 pb-6">
                {oldStockCount > 0 && (
                  <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">Stock alerts</p>
                        <p className="text-xs text-muted-foreground">Review aging phones before they stall sales.</p>
                      </div>
                      <Badge variant="destructive">{oldStockCount}</Badge>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {moreNavItems.map((item) => {
                    const active = currentPath === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMoreOpen(false)}
                        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-foreground"
                        }`}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">Theme</p>
                      <p className="text-xs text-muted-foreground">Switch light and dark mode</p>
                    </div>
                    <ThemeToggle />
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full justify-start rounded-2xl py-6"
                  onClick={() => supabase.auth.signOut()}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}
