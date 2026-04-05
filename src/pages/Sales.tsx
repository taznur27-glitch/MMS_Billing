import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarIcon, DollarSign, Printer, ShoppingCart } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAddSale, useInventory, useParties, useSales } from "@/hooks/useData";
import StatusBadge from "@/components/StatusBadge";
import ImeiScanner from "@/components/ImeiScanner";
import AddPartyDialog from "@/components/AddPartyDialog";
import SaleBill from "@/components/SaleBill";
import ExportDialog from "@/components/ExportDialog";
import type { Sale } from "@/hooks/useData";
import ResponsiveOverlay from "@/components/ResponsiveOverlay";
import MobileStickyAction from "@/components/MobileStickyAction";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Sales() {
  const { data: inventory = [] } = useInventory();
  const { data: sales = [], isLoading } = useSales();
  const { data: parties = [] } = useParties();
  const addSale = useAddSale();
  const isMobile = useIsMobile();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedImei, setSelectedImei] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [saleDate, setSaleDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [billSale, setBillSale] = useState<Sale | null>(null);
  const [step, setStep] = useState(1);
  const billRef = useRef<HTMLDivElement>(null);

  const inStockPhones = inventory.filter((i) => i.status === "In Stock");
  const selectedPhone = selectedImei ? inventory.find((i) => i.imei === selectedImei) : null;
  const profitPreview = selectedPhone ? sellingPrice - selectedPhone.purchase_price : 0;
  const customers = parties.filter((p) => p.type === "Customer" || p.type === "Dealer");

  const getProfit = (imei: string, salePrice: number) => {
    const item = inventory.find((i) => i.imei === imei);
    return item ? salePrice - item.purchase_price : 0;
  };
  const getPartyName = (id?: string | null) => parties.find((p) => p.id === id)?.name || "-";
  const totalProfit = sales.reduce((sum, s) => sum + getProfit(s.imei, s.selling_price), 0);

  const handleImeiScan = (imei: string) => {
    const phone = inStockPhones.find((p) => p.imei === imei);
    if (phone) {
      setSelectedImei(imei);
      setStep(2);
      toast.success(`Found: ${phone.brand} ${phone.model}`);
    } else {
      toast.error(`No in-stock phone found with IMEI: ${imei}`);
    }
  };

  const resetFlow = () => {
    setSelectedImei("");
    setCustomerId("");
    setSellingPrice(0);
    setSaleDate(format(new Date(), "yyyy-MM-dd"));
    setPaymentMode("Cash");
    setNotes("");
    setStep(1);
  };

  const handleSell = async () => {
    if (!selectedImei || sellingPrice <= 0) {
      toast.error("Please fill all required fields");
      return;
    }
    try {
      await addSale.mutateAsync({
        imei: selectedImei,
        customer_id: customerId || null,
        selling_price: sellingPrice,
        sale_date: saleDate,
        payment_mode: paymentMode,
        notes: notes || null,
      });
      toast.success("Sale recorded successfully!");
      setDialogOpen(false);
      resetFlow();
    } catch (err: any) {
      toast.error(err.message || "Failed to record sale");
    }
  };

  const handlePrintBill = (sale: Sale) => {
    setBillSale(sale);
    setTimeout(() => {
      const printContent = billRef.current;
      if (!printContent) return;
      const win = window.open("", "_blank");
      if (!win) {
        toast.error("Please allow popups");
        return;
      }
      win.document.write(`<html><head><title>Invoice</title><style>body{margin:0;padding:20px;font-family:Georgia,serif}table{border-collapse:collapse;width:100%}th,td{padding:8px}@media print{body{padding:0}}</style></head><body>${printContent.innerHTML}</body></html>`);
      win.document.close();
      win.print();
      setBillSale(null);
    }, 100);
  };

  const allSalesFields = ["IMEI", "Phone", "Customer", "Selling Price", "Profit", "Date", "Payment"];
  const salesExportData = useMemo(
    () => sales.map((s) => {
      const item = inventory.find((i) => i.imei === s.imei);
      return {
        IMEI: s.imei,
        Phone: item ? `${item.brand} ${item.model}` : "-",
        Customer: getPartyName(s.customer_id),
        "Selling Price": s.selling_price,
        Profit: getProfit(s.imei, s.selling_price),
        Date: s.sale_date,
        Payment: s.payment_mode,
      };
    }),
    [sales, inventory, parties],
  );

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-20 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Card className="flex-1 border-border shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
              <DollarSign className="h-4 w-4 text-success" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Profit</p>
              <p className={`text-lg font-bold ${totalProfit >= 0 ? "text-success" : "text-destructive"}`}>Rs {totalProfit.toLocaleString("en-IN")}</p>
            </div>
          </CardContent>
        </Card>
        <div className="flex gap-2">
          <ExportDialog data={salesExportData} allFields={allSalesFields} filenamePrefix="sales" title="Sales Export" />
          <Button className="hidden rounded-2xl sm:inline-flex" onClick={() => setDialogOpen(true)}>
            <ShoppingCart className="h-4 w-4" />
            Sell
          </Button>
        </div>
      </div>

      {sales.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <ShoppingCart className="mb-3 h-12 w-12 text-muted-foreground/50" />
          <p className="font-medium">No sales recorded yet</p>
          <Button className="mt-3" onClick={() => setDialogOpen(true)}>Record First Sale</Button>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {sales.map((s) => {
              const item = inventory.find((i) => i.imei === s.imei);
              const profit = getProfit(s.imei, s.selling_price);
              return (
                <Card key={s.id} className="rounded-2xl border-border shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item ? `${item.brand} ${item.model}` : "Phone record"}</p>
                        <p className="mt-1 text-xs text-muted-foreground">IMEI ending {s.imei.slice(-8)}</p>
                      </div>
                      <StatusBadge status={s.payment_mode} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/40 p-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">Selling price</p>
                        <p className="mt-1 font-semibold text-foreground">Rs {s.selling_price.toLocaleString("en-IN")}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Profit</p>
                        <p className={`mt-1 font-semibold ${profit >= 0 ? "text-success" : "text-destructive"}`}>Rs {profit.toLocaleString("en-IN")}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{getPartyName(s.customer_id)}</span>
                      <span>{s.sale_date}</span>
                    </div>
                    <Button variant="outline" className="w-full rounded-2xl" onClick={() => handlePrintBill(s)}>
                      <Printer className="h-4 w-4" />
                      Print Bill
                    </Button>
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
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">IMEI</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Phone</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Customer</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Selling Price</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Profit</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Payment</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground">Bill</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((s) => {
                      const item = inventory.find((i) => i.imei === s.imei);
                      const profit = getProfit(s.imei, s.selling_price);
                      return (
                        <tr key={s.id} className="border-b border-border/50">
                          <td className="px-4 py-3 font-mono-imei">{s.imei.slice(-8)}</td>
                          <td className="px-4 py-3">{item ? `${item.brand} ${item.model}` : "-"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{getPartyName(s.customer_id)}</td>
                          <td className="px-4 py-3 text-right price-text">Rs {s.selling_price.toLocaleString("en-IN")}</td>
                          <td className={`px-4 py-3 text-right font-semibold ${profit >= 0 ? "text-success" : "text-destructive"}`}>Rs {profit.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-3 text-muted-foreground">{s.sale_date}</td>
                          <td className="px-4 py-3"><StatusBadge status={s.payment_mode} /></td>
                          <td className="px-4 py-3 text-center">
                            <Button variant="ghost" size="icon" onClick={() => handlePrintBill(s)} title="Print Bill"><Printer className="h-4 w-4" /></Button>
                          </td>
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

      <ResponsiveOverlay
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetFlow();
        }}
        title="Sell phone"
        description="Move through the sale step by step on mobile."
        desktopClassName="max-w-md"
        mobileClassName="mobile-sheet-scroll"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-muted/40 p-2 text-xs font-medium">
            {[1, 2, 3].map((number) => (
              <button
                key={number}
                className={`rounded-xl px-3 py-2 ${step === number ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                onClick={() => setStep(number)}
                type="button"
              >
                Step {number}
              </button>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <Label>Phone (IMEI)<span className="ml-0.5 text-destructive">*</span></Label>
                <div className="mt-1 flex gap-2">
                  <Select value={selectedImei} onValueChange={setSelectedImei}>
                    <SelectTrigger className="flex-1"><SelectValue placeholder="Select in-stock phone" /></SelectTrigger>
                    <SelectContent>
                      {inStockPhones.map((p) => (
                        <SelectItem key={p.imei} value={p.imei}>{p.brand} {p.model} - Rs {p.purchase_price.toLocaleString("en-IN")} ({p.imei.slice(-6)})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <ImeiScanner onScan={handleImeiScan} />
                </div>
              </div>
              {selectedPhone && (
                <Card className="rounded-2xl border-border">
                  <CardContent className="p-4 text-sm">
                    <p className="font-semibold text-foreground">{selectedPhone.brand} {selectedPhone.model}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Cost price Rs {selectedPhone.purchase_price.toLocaleString("en-IN")}</p>
                  </CardContent>
                </Card>
              )}
              <Button className="w-full" disabled={!selectedImei} onClick={() => setStep(2)}>Continue to customer</Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <Label>Customer / Dealer</Label>
                <div className="mt-1 flex gap-1.5">
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="flex-1"><SelectValue placeholder="Select customer" /></SelectTrigger>
                    <SelectContent>{customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.type})</SelectItem>)}</SelectContent>
                  </Select>
                  <AddPartyDialog onAdded={(id) => setCustomerId(id)} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                <Button className="flex-1" onClick={() => setStep(3)}>Continue to pricing</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <Label>Selling Price (Rs)<span className="ml-0.5 text-destructive">*</span></Label>
                <Input type="number" inputMode="numeric" value={sellingPrice || ""} onChange={(e) => setSellingPrice(Number(e.target.value))} className="mt-1" min={1} />
                {selectedPhone && sellingPrice > 0 && (
                  <p className={`mt-1 text-xs font-medium ${profitPreview >= 0 ? "text-success" : "text-destructive"}`}>Profit: Rs {profitPreview.toLocaleString("en-IN")}</p>
                )}
              </div>
              <div>
                <Label>Sale Date</Label>
                <div className="relative mt-1">
                  <CalendarIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} className="pl-9" />
                </div>
              </div>
              <div>
                <Label>Payment Mode</Label>
                <Select value={paymentMode} onValueChange={setPaymentMode}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{["Cash", "UPI", "Bank Transfer", "Credit"].map((mode) => <SelectItem key={mode} value={mode}>{mode}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1" rows={2} placeholder="Optional..." />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>Back</Button>
                <Button className="flex-1" onClick={handleSell} disabled={addSale.isPending}>{addSale.isPending ? "Recording..." : "Record Sale"}</Button>
              </div>
            </div>
          )}
        </div>
      </ResponsiveOverlay>

      {isMobile && (
        <MobileStickyAction>
          <Button className="w-full rounded-2xl py-6" onClick={() => setDialogOpen(true)}>
            <ShoppingCart className="h-4 w-4" />
            Sell Phone
          </Button>
        </MobileStickyAction>
      )}

      {billSale && (
        <div className="fixed -left-[9999px]">
          <SaleBill ref={billRef} sale={billSale} phone={inventory.find((i) => i.imei === billSale.imei)} customer={parties.find((p) => p.id === billSale.customer_id)} />
        </div>
      )}
    </div>
  );
}
