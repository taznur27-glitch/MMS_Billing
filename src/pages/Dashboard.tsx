import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Package,
  PlusCircle,
  RotateCcw,
  ScanLine,
  Search,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getOldStockFlag, useInventory, useParties, useReturns, useSales, useTransactions } from "@/hooks/useData";
import StatusBadge from "@/components/StatusBadge";
import PhoneTimeline from "@/components/PhoneTimeline";
import ImeiScanner from "@/components/ImeiScanner";
import type { InventoryItem } from "@/hooks/useData";
import { toast } from "sonner";
import ResponsiveOverlay from "@/components/ResponsiveOverlay";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Dashboard() {
  const { data: inventory = [], isLoading: invLoading } = useInventory();
  const { data: sales = [], isLoading: salesLoading } = useSales();
  const { data: transactions = [], isLoading: txnLoading } = useTransactions();
  const { data: parties = [] } = useParties();
  const { data: returns = [] } = useReturns();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [search, setSearch] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<InventoryItem | null>(null);
  const [showCharts, setShowCharts] = useState(false);

  const isLoading = invLoading || salesLoading || txnLoading;
  const inStockCount = inventory.filter((i) => i.status === "In Stock").length;
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();
  const today = now.toISOString().slice(0, 10);

  const salesThisMonth = sales.filter((s) => {
    const d = new Date(s.sale_date);
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
  });
  const salesToday = sales.filter((sale) => sale.sale_date === today).length;

  const getProfit = (sale: typeof sales[0]) => {
    const item = inventory.find((i) => i.imei === sale.imei);
    return item ? sale.selling_price - item.purchase_price : 0;
  };

  const profitThisMonth = salesThisMonth.reduce((sum, s) => sum + getProfit(s), 0);
  const oldStockCount = inventory.filter((i) => getOldStockFlag(i).type === "old").length;
  const pendingReturnsCount = returns.filter((ret) => ret.status === "Pending").length;

  const chartData = useMemo(() => {
    const months: { name: string; sales: number; profit: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(thisYear, thisMonth - i, 1);
      const monthSales = sales.filter((s) => {
        const sd = new Date(s.sale_date);
        return sd.getMonth() === d.getMonth() && sd.getFullYear() === d.getFullYear();
      });
      months.push({
        name: d.toLocaleDateString("en-US", { month: "short" }),
        sales: monthSales.length,
        profit: monthSales.reduce((sum, s) => sum + getProfit(s), 0),
      });
    }
    return months;
  }, [inventory, sales, thisMonth, thisYear]);

  const getPartyName = (id?: string | null) => parties.find((p) => p.id === id)?.name || "-";
  const recentTxns = [...transactions].slice(0, 5);
  const searchResults = useMemo(() => {
    if (!search) return [];
    const q = search.toLowerCase();
    return inventory
      .filter((i) => i.imei.includes(q) || i.brand.toLowerCase().includes(q) || i.model.toLowerCase().includes(q))
      .slice(0, 8);
  }, [inventory, search]);

  const stats = [
    { label: "In Stock", value: inStockCount, helper: "ready to sell", icon: Package, color: "text-success", link: "/inventory" },
    { label: "Sales Today", value: salesToday, helper: `${salesThisMonth.length} this month`, icon: ShoppingCart, color: "text-primary", link: "/sales" },
    { label: "Profit Month", value: `Rs ${profitThisMonth.toLocaleString("en-IN")}`, helper: "margin snapshot", icon: TrendingUp, color: profitThisMonth >= 0 ? "text-success" : "text-destructive", link: "/sales" },
    { label: "Old Stock", value: oldStockCount, helper: `${pendingReturnsCount} pending returns`, icon: AlertTriangle, color: oldStockCount > 0 ? "text-destructive" : "text-muted-foreground", link: "/inventory" },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  const handleImeiScan = (imei: string) => {
    const phone = inventory.find((i) => i.imei === imei);
    if (phone) {
      setSelectedPhone(phone);
      toast.success(`Found: ${phone.brand} ${phone.model}`);
    } else {
      toast.error(`No phone found with IMEI: ${imei}`);
    }
  };

  return (
    <div className="space-y-6">
      {oldStockCount > 0 && (
        <Card className="border-destructive/20 bg-destructive/5 shadow-sm">
          <CardContent className="flex items-start justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-semibold text-foreground">Old stock needs action</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {oldStockCount} phones have been in stock for more than 30 days.
              </p>
            </div>
            <Button size="sm" onClick={() => navigate("/inventory")}>
              Review
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="relative max-w-xl">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by IMEI, brand, or model"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-2xl pl-9"
            />
          </div>
          <ImeiScanner onScan={handleImeiScan} />
        </div>
        {searchResults.length > 0 && (
          <Card className="absolute left-0 right-0 top-full z-50 mt-1 border-border shadow-lg">
            <CardContent className="p-1">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                  onClick={() => {
                    setSelectedPhone(item);
                    setSearch("");
                  }}
                >
                  <div>
                    <span className="font-medium text-foreground">{item.brand} {item.model}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{item.imei.slice(-6)}</span>
                  </div>
                  <StatusBadge status={item.status} />
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Button asChild className="h-auto justify-start rounded-2xl px-4 py-4">
          <Link to="/sales">
            <DollarSign className="h-4 w-4" />
            Sell Phone
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-auto justify-start rounded-2xl px-4 py-4">
          <Link to="/inventory/add">
            <PlusCircle className="h-4 w-4" />
            Add Phone
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-auto justify-start rounded-2xl px-4 py-4">
          <Link to="/returns">
            <RotateCcw className="h-4 w-4" />
            Record Return
          </Link>
        </Button>
        <Button asChild variant="secondary" className="h-auto justify-start rounded-2xl px-4 py-4 lg:hidden">
          <Link to="/inventory">
            <ScanLine className="h-4 w-4" />
            Browse Stock
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map((s) => (
          <Card
            key={s.label}
            className="cursor-pointer rounded-2xl border-border shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
            onClick={() => navigate(s.link)}
          >
            <CardContent className="flex items-start justify-between p-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                <p className={`mt-1 text-lg font-bold lg:text-2xl ${s.color}`}>{s.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{s.helper}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted">
                <s.icon className={`h-4 w-4 ${s.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <button
          className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-left lg:hidden"
          onClick={() => setShowCharts((prev) => !prev)}
        >
          <div>
            <p className="text-sm font-semibold">Performance snapshot</p>
            <p className="text-xs text-muted-foreground">Charts stay available but sit below faster daily actions.</p>
          </div>
          {showCharts ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        <div className={`${isMobile && !showCharts ? "hidden" : "grid"} gap-4 lg:grid-cols-2`}>
          <Card className="cursor-pointer border-border shadow-sm transition-shadow hover:shadow-md" onClick={() => navigate("/sales")}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Monthly Sales</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip />
                  <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="cursor-pointer border-border shadow-sm transition-shadow hover:shadow-md" onClick={() => navigate("/sales")}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Profit Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip />
                  <Line type="monotone" dataKey="profit" stroke="hsl(var(--success))" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border shadow-sm lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild className="w-full justify-start gap-2" size="sm">
              <Link to="/inventory/add"><PlusCircle className="h-4 w-4" /> Add Phone</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start gap-2" size="sm">
              <Link to="/sales"><DollarSign className="h-4 w-4" /> Sell Phone</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-2 py-2 text-left text-xs font-medium text-muted-foreground">Type</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-muted-foreground">IMEI</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-muted-foreground">Party</th>
                    <th className="px-2 py-2 text-right text-xs font-medium text-muted-foreground">Amount</th>
                    <th className="px-2 py-2 text-right text-xs font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTxns.map((t) => {
                    const phone = inventory.find((i) => i.imei === t.imei);
                    return (
                      <tr
                        key={t.id}
                        className="cursor-pointer border-b border-border/50 transition-colors hover:bg-accent/50"
                        onClick={() => phone && setSelectedPhone(phone)}
                      >
                        <td className="px-2 py-2"><StatusBadge status={t.type} /></td>
                        <td className="px-2 py-2 font-mono-imei">{t.imei?.slice(-6) || "-"}</td>
                        <td className="px-2 py-2 text-muted-foreground">{getPartyName(t.party_id)}</td>
                        <td className="px-2 py-2 text-right price-text">Rs {t.amount.toLocaleString("en-IN")}</td>
                        <td className="px-2 py-2 text-right text-xs text-muted-foreground">{t.txn_date}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {recentTxns.map((t) => {
                const phone = inventory.find((i) => i.imei === t.imei);
                return (
                  <button
                    key={t.id}
                    className="w-full rounded-2xl border border-border p-4 text-left transition-colors hover:bg-accent/30"
                    onClick={() => phone && setSelectedPhone(phone)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {phone ? `${phone.brand} ${phone.model}` : "Phone record"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">IMEI ending {t.imei?.slice(-6) || "N/A"}</p>
                      </div>
                      <StatusBadge status={t.type} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">Party</p>
                        <p className="mt-1 font-medium text-foreground">{getPartyName(t.party_id)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Amount</p>
                        <p className="mt-1 font-semibold text-foreground">Rs {t.amount.toLocaleString("en-IN")}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">{t.txn_date}</p>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <ResponsiveOverlay
        open={!!selectedPhone}
        onOpenChange={() => setSelectedPhone(null)}
        title={selectedPhone ? `${selectedPhone.brand} ${selectedPhone.model}` : undefined}
        description={selectedPhone ? `IMEI ${selectedPhone.imei}` : undefined}
        desktopClassName="max-h-[80vh] max-w-md overflow-y-auto"
        mobileClassName="mobile-sheet-scroll"
      >
        {selectedPhone && (
          <PhoneTimeline phone={selectedPhone} sales={sales} returns={returns} parties={parties} />
        )}
      </ResponsiveOverlay>
    </div>
  );
}
