import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarIcon, PlusCircle, RotateCcw } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAddReturn, useInventory, useParties, useReturns } from "@/hooks/useData";
import StatusBadge from "@/components/StatusBadge";
import ImeiScanner from "@/components/ImeiScanner";
import AddPartyDialog from "@/components/AddPartyDialog";
import ResponsiveOverlay from "@/components/ResponsiveOverlay";
import MobileStickyAction from "@/components/MobileStickyAction";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Returns() {
  const { data: returns = [], isLoading } = useReturns();
  const { data: inventory = [] } = useInventory();
  const { data: parties = [] } = useParties();
  const addReturn = useAddReturn();
  const isMobile = useIsMobile();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [returnType, setReturnType] = useState<"Sales Return" | "Purchase Return">("Sales Return");
  const [selectedImei, setSelectedImei] = useState("");
  const [partyId, setPartyId] = useState("");
  const [returnDate, setReturnDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [returnReason, setReturnReason] = useState("");
  const [amountRefunded, setAmountRefunded] = useState<number>(0);
  const [status, setStatus] = useState<"Pending" | "Processed">("Pending");
  const [reasonError, setReasonError] = useState("");

  const getPartyName = (id?: string | null) => parties.find((p) => p.id === id)?.name || "-";

  const handleImeiScan = (imei: string) => {
    const phone = inventory.find((p) => p.imei === imei);
    if (phone) {
      setSelectedImei(imei);
      toast.success(`Found: ${phone.brand} ${phone.model}`);
    } else {
      toast.error(`No phone found with IMEI: ${imei}`);
    }
  };

  const handleAddReturn = async () => {
    if (!returnReason || returnReason.length < 10) {
      setReasonError("Please provide a reason for the return (min 10 characters)");
      return;
    }
    if (!selectedImei) {
      toast.error("Please select a phone");
      return;
    }
    try {
      await addReturn.mutateAsync({
        return_type: returnType,
        imei: selectedImei,
        party_id: partyId || null,
        return_date: returnDate,
        return_reason: returnReason,
        amount_refunded: amountRefunded || null,
        status,
      });
      toast.success("Return recorded successfully!");
      setDialogOpen(false);
      setReturnReason("");
      setSelectedImei("");
      setReasonError("");
    } catch (err: any) {
      toast.error(err.message || "Failed to record return");
    }
  };

  const salesReturns = returns.filter((r) => r.return_type === "Sales Return");
  const purchaseReturns = returns.filter((r) => r.return_type === "Purchase Return");

  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;

  const ReturnCards = ({ items }: { items: typeof returns }) =>
    items.length === 0 ? (
      <div className="flex flex-col items-center py-16">
        <RotateCcw className="mb-3 h-12 w-12 text-muted-foreground/50" />
        <p className="font-medium">No returns recorded</p>
        <Button className="mt-3" onClick={() => setDialogOpen(true)}>Record Return</Button>
      </div>
    ) : (
      <div className="space-y-3">
        {items.map((r) => {
          const item = inventory.find((i) => i.imei === r.imei);
          return (
            <Card key={r.id} className="rounded-2xl border-border shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item ? `${item.brand} ${item.model}` : "Phone record"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">IMEI ending {r.imei.slice(-8)}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Party</p>
                    <p className="mt-1 font-medium text-foreground">{getPartyName(r.party_id)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Refunded</p>
                    <p className="mt-1 font-medium text-foreground">Rs {(r.amount_refunded || 0).toLocaleString("en-IN")}</p>
                  </div>
                </div>
                <p className="rounded-2xl bg-muted/40 p-3 text-xs text-foreground">{r.return_reason}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <StatusBadge status={r.return_type} />
                  <span>{r.return_date}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button className="hidden rounded-2xl sm:inline-flex" onClick={() => setDialogOpen(true)}>
          <PlusCircle className="h-4 w-4" />
          Add Return
        </Button>
      </div>

      <Tabs defaultValue="sales-returns">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sales-returns">Sales Returns</TabsTrigger>
          <TabsTrigger value="purchase-returns">Purchase Returns</TabsTrigger>
        </TabsList>
        <TabsContent value="sales-returns"><ReturnCards items={salesReturns} /></TabsContent>
        <TabsContent value="purchase-returns"><ReturnCards items={purchaseReturns} /></TabsContent>
      </Tabs>

      <ResponsiveOverlay
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Record Return"
        description="Capture the return details without leaving the current screen."
        desktopClassName="max-w-md"
        mobileClassName="mobile-sheet-scroll"
      >
        <div className="space-y-3">
          <div>
            <Label>Return Type<span className="ml-0.5 text-destructive">*</span></Label>
            <Select value={returnType} onValueChange={(v) => setReturnType(v as any)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Sales Return">Sales Return</SelectItem><SelectItem value="Purchase Return">Purchase Return</SelectItem></SelectContent>
            </Select>
          </div>
          <div>
            <Label>Phone (IMEI)<span className="ml-0.5 text-destructive">*</span></Label>
            <div className="mt-1 flex gap-2">
              <Select value={selectedImei} onValueChange={setSelectedImei}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Select phone" /></SelectTrigger>
                <SelectContent>
                  {inventory.filter((p) => (returnType === "Sales Return" ? p.status === "Sold" : p.status === "In Stock")).map((p) => (
                    <SelectItem key={p.imei} value={p.imei}>{p.brand} {p.model} ({p.imei.slice(-6)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ImeiScanner onScan={handleImeiScan} />
            </div>
          </div>
          <div>
            <Label>Party</Label>
            <div className="mt-1 flex gap-1.5">
              <Select value={partyId} onValueChange={setPartyId}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Select party" /></SelectTrigger>
                <SelectContent>{parties.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
              <AddPartyDialog onAdded={(id) => setPartyId(id)} />
            </div>
          </div>
          <div>
            <Label>Return Date</Label>
            <div className="relative mt-1">
              <CalendarIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="pl-9" />
            </div>
          </div>
          <div>
            <Label>Return Reason<span className="ml-0.5 text-destructive">*</span></Label>
            <Textarea className="mt-1" rows={3} placeholder="Why is this being returned? (min 10 chars)" value={returnReason} onChange={(e) => { setReturnReason(e.target.value); setReasonError(""); }} />
            {reasonError && <p className="mt-1 text-xs text-destructive">{reasonError}</p>}
          </div>
          <div>
            <Label>Amount Refunded (Rs)</Label>
            <Input type="number" inputMode="numeric" className="mt-1" value={amountRefunded || ""} onChange={(e) => setAmountRefunded(Number(e.target.value))} min={0} />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as any)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Pending">Pending</SelectItem><SelectItem value="Processed">Processed</SelectItem></SelectContent>
            </Select>
          </div>
          <Button className="w-full" onClick={handleAddReturn} disabled={addReturn.isPending}>{addReturn.isPending ? "Recording..." : "Record Return"}</Button>
        </div>
      </ResponsiveOverlay>

      {isMobile && (
        <MobileStickyAction>
          <Button className="w-full rounded-2xl py-6" onClick={() => setDialogOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Add Return
          </Button>
        </MobileStickyAction>
      )}
    </div>
  );
}
