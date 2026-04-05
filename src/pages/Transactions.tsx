import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { List, Search, SlidersHorizontal } from "lucide-react";
import { useInventory, useParties, useTransactions } from "@/hooks/useData";
import StatusBadge from "@/components/StatusBadge";
import ResponsiveOverlay from "@/components/ResponsiveOverlay";

const typeFilters = ["All", "Purchase", "Sale", "Purchase Return", "Sales Return"] as const;

export default function Transactions() {
  const { data: transactions = [], isLoading } = useTransactions();
  const { data: inventory = [] } = useInventory();
  const { data: parties = [] } = useParties();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const getPartyName = (id?: string | null) => parties.find((p) => p.id === id)?.name || "-";

  const filtered = useMemo(() => {
    let items = [...transactions];
    if (typeFilter !== "All") items = items.filter((t) => t.type === typeFilter);
    if (search) items = items.filter((t) => t.imei?.includes(search));
    return items;
  }, [transactions, search, typeFilter]);

  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by IMEI..." value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-2xl pl-9" />
        </div>
        <Button variant="outline" className="rounded-2xl sm:w-auto" onClick={() => setFiltersOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" />
          Type Filter
        </Button>
      </div>

      <div className="hidden flex-wrap gap-2 md:flex">
        {typeFilters.map((f) => (
          <Button key={f} variant={typeFilter === f ? "default" : "outline"} size="sm" onClick={() => setTypeFilter(f)} className="text-xs">{f}</Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center py-20">
          <List className="mb-3 h-12 w-12 text-muted-foreground/50" />
          <p className="font-medium">{search ? `No results for \"${search}\"` : "No transactions yet"}</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((t) => {
              const item = t.imei ? inventory.find((i) => i.imei === t.imei) : undefined;
              return (
                <Card key={t.id} className="rounded-2xl border-border shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item ? `${item.brand} ${item.model}` : "Transaction"}</p>
                        <p className="mt-1 text-xs text-muted-foreground">IMEI ending {t.imei?.slice(-8) || "N/A"}</p>
                      </div>
                      <StatusBadge status={t.type} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">Party</p>
                        <p className="mt-1 font-medium text-foreground">{getPartyName(t.party_id)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Amount</p>
                        <p className="mt-1 font-medium text-foreground">Rs {t.amount.toLocaleString("en-IN")}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{t.txn_date}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="hidden border-border shadow-sm md:block">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">IMEI</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Phone</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Party</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Date</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((t) => {
                      const item = t.imei ? inventory.find((i) => i.imei === t.imei) : undefined;
                      return (
                        <tr key={t.id} className="border-b border-border/50">
                          <td className="px-4 py-3"><StatusBadge status={t.type} /></td>
                          <td className="px-4 py-3 font-mono-imei">{t.imei?.slice(-8) || "-"}</td>
                          <td className="px-4 py-3">{item ? `${item.brand} ${item.model}` : "-"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{getPartyName(t.party_id)}</td>
                          <td className="px-4 py-3 text-muted-foreground">{t.txn_date}</td>
                          <td className="px-4 py-3 text-right price-text">Rs {t.amount.toLocaleString("en-IN")}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <ResponsiveOverlay open={filtersOpen} onOpenChange={setFiltersOpen} title="Filter transactions" description="Keep the list focused on the transaction type you need." desktopClassName="max-w-md" mobileClassName="mobile-sheet-scroll">
        <div className="flex flex-wrap gap-2">
          {typeFilters.map((f) => (
            <Button key={f} variant={typeFilter === f ? "default" : "outline"} size="sm" onClick={() => setTypeFilter(f)} className="rounded-full text-xs">{f}</Button>
          ))}
        </div>
      </ResponsiveOverlay>
    </div>
  );
}
