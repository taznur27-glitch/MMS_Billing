import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Package, PlusCircle, SlidersHorizontal, X } from "lucide-react";
import { useInventory, useParties, useSales, useReturns, getStockAgeDays, getWarrantyAlert, getOldStockFlag } from "@/hooks/useData";
import StatusBadge from "@/components/StatusBadge";
import PhoneTimeline from "@/components/PhoneTimeline";
import ExportDialog from "@/components/ExportDialog";
import PriceListGenerator from "@/components/PriceListGenerator";
import type { InventoryItem } from "@/hooks/useData";
import ResponsiveOverlay from "@/components/ResponsiveOverlay";
import MobileStickyAction from "@/components/MobileStickyAction";
import { useIsMobile } from "@/hooks/use-mobile";

const statusFilters = ["All", "In Stock", "Sold", "Returned"] as const;
const conditionFilters = ["All", "New", "Refurbished", "Used"] as const;
const sortOptions = [
  { label: "Newest First", key: "newest" },
  { label: "Oldest First", key: "oldest" },
  { label: "Price Low to High", key: "price-asc" },
  { label: "Price High to Low", key: "price-desc" },
] as const;

export default function Inventory() {
  const { data: inventory = [], isLoading } = useInventory();
  const { data: parties = [] } = useParties();
  const { data: sales = [] } = useSales();
  const { data: returns = [] } = useReturns();
  const isMobile = useIsMobile();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [brandFilter, setBrandFilter] = useState<string>("");
  const [conditionFilter, setConditionFilter] = useState<string>("All");
  const [priceMin, setPriceMin] = useState<string>("");
  const [priceMax, setPriceMax] = useState<string>("");
  const [sort, setSort] = useState<string>("newest");
  const [selectedPhone, setSelectedPhone] = useState<InventoryItem | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const getPartyName = (id?: string | null) => parties.find((p) => p.id === id)?.name || "-";

  const brandSummary = useMemo(() => {
    const map: Record<string, { total: number; inStock: number; sold: number; totalValue: number }> = {};
    inventory.forEach((item) => {
      if (!map[item.brand]) map[item.brand] = { total: 0, inStock: 0, sold: 0, totalValue: 0 };
      map[item.brand].total += 1;
      if (item.status === "In Stock") {
        map[item.brand].inStock += 1;
        map[item.brand].totalValue += item.purchase_price;
      }
      if (item.status === "Sold") map[item.brand].sold += 1;
    });
    return Object.entries(map).sort((a, b) => b[1].total - a[1].total);
  }, [inventory]);

  const filtered = useMemo(() => {
    let items = [...inventory];
    if (statusFilter !== "All") items = items.filter((i) => i.status === statusFilter);
    if (conditionFilter !== "All") items = items.filter((i) => i.condition === conditionFilter);
    if (brandFilter) items = items.filter((i) => i.brand === brandFilter);
    if (priceMin) items = items.filter((i) => i.purchase_price >= Number(priceMin));
    if (priceMax) items = items.filter((i) => i.purchase_price <= Number(priceMax));
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((i) => i.imei.includes(q) || i.brand.toLowerCase().includes(q) || i.model.toLowerCase().includes(q));
    }
    switch (sort) {
      case "oldest":
        items.sort((a, b) => new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime());
        break;
      case "price-asc":
        items.sort((a, b) => a.purchase_price - b.purchase_price);
        break;
      case "price-desc":
        items.sort((a, b) => b.purchase_price - a.purchase_price);
        break;
      default:
        items.sort((a, b) => new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime());
    }
    return items;
  }, [inventory, search, statusFilter, conditionFilter, brandFilter, priceMin, priceMax, sort]);

  const allExportFields = ["IMEI", "Brand", "Model", "RAM", "Storage", "Color", "Condition", "Status", "Purchase Price", "Purchase Date", "Source", "Supplier", "Warranty", "Warranty Expiry"];

  const exportData = useMemo(
    () =>
      filtered.map((i) => ({
        IMEI: i.imei,
        Brand: i.brand,
        Model: i.model,
        RAM: i.ram,
        Storage: i.storage,
        Color: i.color,
        Condition: i.condition,
        Status: i.status,
        "Purchase Price": i.purchase_price,
        "Purchase Date": i.purchase_date,
        Source: i.purchase_source,
        Supplier: getPartyName(i.supplier_id),
        Warranty: i.warranty_status,
        "Warranty Expiry": i.warranty_expiry || "",
      })),
    [filtered],
  );

  const activeFilters = [statusFilter !== "All" ? statusFilter : "", conditionFilter !== "All" ? conditionFilter : "", brandFilter, priceMin || priceMax ? `Price ${priceMin || 0}-${priceMax || "max"}` : ""].filter(Boolean);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full max-w-md" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const filterControls = (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold">Status</p>
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((f) => (
            <Button key={f} variant={statusFilter === f ? "default" : "outline"} size="sm" onClick={() => setStatusFilter(f)} className="rounded-full text-xs">
              {f}
            </Button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Condition</p>
        <div className="flex flex-wrap gap-2">
          {conditionFilters.map((f) => (
            <Button key={f} variant={conditionFilter === f ? "default" : "outline"} size="sm" onClick={() => setConditionFilter(f)} className="rounded-full text-xs">
              {f}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="mb-2 text-sm font-semibold">Min price</p>
          <Input type="number" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} placeholder="0" inputMode="numeric" />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Max price</p>
          <Input type="number" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} placeholder="50000" inputMode="numeric" />
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Sort</p>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          {sortOptions.map((option) => (
            <option key={option.key} value={option.key}>{option.label}</option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => { setStatusFilter("All"); setConditionFilter("All"); setBrandFilter(""); setPriceMin(""); setPriceMax(""); setSort("newest"); }}>
          Clear
        </Button>
        <Button className="flex-1" onClick={() => setFiltersOpen(false)}>Apply</Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {brandSummary.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Brands in stock</p>
            {brandFilter && (
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => setBrandFilter("")}>Clear brand</Button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {brandSummary.map(([brand, stats]) => (
              <button
                key={brand}
                className={`min-w-[146px] rounded-2xl border p-3 text-left ${brandFilter === brand ? "border-primary bg-primary/10" : "border-border bg-card"}`}
                onClick={() => setBrandFilter(brandFilter === brand ? "" : brand)}
              >
                <p className="text-sm font-semibold text-foreground">{brand}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stats.inStock} in stock · {stats.sold} sold</p>
                <p className="mt-2 text-xs font-medium text-foreground">Rs {stats.totalValue.toLocaleString("en-IN")}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search IMEI, brand, model" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-2xl pl-9" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-2xl" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
          <PriceListGenerator />
          <ExportDialog data={exportData} allFields={allExportFields} filenamePrefix="inventory" title="Inventory Export" />
          <Button asChild size="sm" className="hidden gap-1.5 rounded-2xl sm:inline-flex">
            <Link to="/inventory/add"><PlusCircle className="h-4 w-4" /> Add Phone</Link>
          </Button>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeFilters.map((filter) => (
            <span key={filter} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              {filter}
            </span>
          ))}
        </div>
      )}

      {!isMobile && (
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex flex-wrap gap-1.5">
            {statusFilters.map((f) => (
              <Button key={f} variant={statusFilter === f ? "default" : "outline"} size="sm" onClick={() => setStatusFilter(f)} className="text-xs">{f}</Button>
            ))}
          </div>
          <div className="hidden h-5 w-px bg-border sm:block" />
          <div className="flex flex-wrap gap-1.5">
            {conditionFilters.map((f) => (
              <Button key={f} variant={conditionFilter === f ? "default" : "outline"} size="sm" onClick={() => setConditionFilter(f)} className="text-xs">{f}</Button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Package className="mb-3 h-12 w-12 text-muted-foreground/50" />
          <p className="font-medium text-foreground">{search || brandFilter ? "No results found" : "No phones in inventory yet"}</p>
          {!search && !brandFilter && <Button asChild size="sm" className="mt-3"><Link to="/inventory/add">Add Your First Phone</Link></Button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const age = getStockAgeDays(item.purchase_date);
            const warranty = getWarrantyAlert(item);
            const oldFlag = getOldStockFlag(item);
            return (
              <Card key={item.id} className="cursor-pointer rounded-2xl border-border shadow-sm card-hover" onClick={() => setSelectedPhone(item)}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{item.brand} {item.model}</p>
                      <p className="mt-1 text-xs text-muted-foreground">IMEI ending {item.imei.slice(-6)}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={item.condition} />
                    {oldFlag.label && <StatusBadge status={oldFlag.type === "old" ? "Old Stock" : "Aging"} />}
                    {warranty.type === "expiring" && <span className="text-xs font-medium text-destructive">Warranty expiring</span>}
                  </div>
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/40 p-3 text-xs">
                    <div>
                      <p className="text-muted-foreground">Purchase</p>
                      <p className="mt-1 font-semibold text-foreground">Rs {item.purchase_price.toLocaleString("en-IN")}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Stock age</p>
                      <p className="mt-1 font-semibold text-foreground">{item.status === "In Stock" ? `${age} days` : item.status}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ResponsiveOverlay
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter inventory"
        description="Tune the list for quick decision-making on mobile."
        desktopClassName="max-w-lg"
        mobileClassName="mobile-sheet-scroll"
      >
        {filterControls}
      </ResponsiveOverlay>

      <ResponsiveOverlay
        open={!!selectedPhone}
        onOpenChange={() => setSelectedPhone(null)}
        title={selectedPhone ? `${selectedPhone.brand} ${selectedPhone.model}` : undefined}
        description={selectedPhone ? `IMEI ${selectedPhone.imei}` : undefined}
        desktopClassName="max-h-[80vh] max-w-md overflow-y-auto"
        mobileClassName="mobile-sheet-scroll"
      >
        {selectedPhone && <PhoneTimeline phone={selectedPhone} sales={sales} returns={returns} parties={parties} />}
      </ResponsiveOverlay>

      {isMobile && (
        <MobileStickyAction>
          <Button asChild className="w-full rounded-2xl py-6">
            <Link to="/inventory/add"><PlusCircle className="h-4 w-4" /> Add Phone</Link>
          </Button>
        </MobileStickyAction>
      )}
    </div>
  );
}
