import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Download, PlusCircle, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { useAddParty, useParties } from "@/hooks/useData";
import { downloadCsv } from "@/lib/exportCsv";
import type { Party } from "@/hooks/useData";
import ResponsiveOverlay from "@/components/ResponsiveOverlay";
import MobileStickyAction from "@/components/MobileStickyAction";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Parties() {
  const { data: parties = [], isLoading } = useParties();
  const addParty = useAddParty();
  const isMobile = useIsMobile();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partyType, setPartyType] = useState<"Dealer" | "Customer">("Dealer");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");

  const filterParties = (type: string) => parties.filter((p) => p.type === type && (!search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.phone || "").includes(search)));

  const handleAddParty = async () => {
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    try {
      await addParty.mutateAsync({ name, phone: phone || null, type: partyType, city: city || null, notes: notes || null });
      toast.success("Party added successfully!");
      setDialogOpen(false);
      setName("");
      setPhone("");
      setCity("");
      setNotes("");
    } catch (err: any) {
      toast.error(err.message || "Failed to add party");
    }
  };

  const handleExport = (type?: string) => {
    const items = type ? parties.filter((p) => p.type === type) : parties;
    const data = items.map((p) => ({ Name: p.name, Phone: p.phone || "", Type: p.type, City: p.city || "", Notes: p.notes || "" }));
    downloadCsv(data, `parties_${type || "all"}_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-10 w-full max-w-md" /><Skeleton className="h-64 rounded-xl" /></div>;

  const PartyCards = ({ items }: { items: Party[] }) => (
    items.length === 0 ? (
      <div className="flex flex-col items-center py-16">
        <Users className="mb-3 h-12 w-12 text-muted-foreground/50" />
        <p className="font-medium">{search ? `No results for \"${search}\"` : "No parties added yet"}</p>
        <Button className="mt-3" onClick={() => setDialogOpen(true)}>Add Party</Button>
      </div>
    ) : (
      <div className="space-y-3">
        {items.map((p) => (
          <Card key={p.id} className="rounded-2xl border-border shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{p.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{p.phone || "No phone number"}</p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">{p.type}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">City</p>
                  <p className="mt-1 font-medium text-foreground">{p.city || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Notes</p>
                  <p className="mt-1 font-medium text-foreground">{p.notes || "-"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-2xl pl-9" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 rounded-2xl" onClick={() => handleExport()}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Button size="sm" className="hidden gap-1.5 rounded-2xl sm:inline-flex" onClick={() => setDialogOpen(true)}>
            <PlusCircle className="h-4 w-4" /> Add Party
          </Button>
        </div>
      </div>
      <Tabs defaultValue="dealers">
        <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="dealers">Dealers</TabsTrigger><TabsTrigger value="customers">Customers</TabsTrigger></TabsList>
        <TabsContent value="dealers"><PartyCards items={filterParties("Dealer")} /></TabsContent>
        <TabsContent value="customers"><PartyCards items={filterParties("Customer")} /></TabsContent>
      </Tabs>

      <ResponsiveOverlay open={dialogOpen} onOpenChange={setDialogOpen} title="Add Party" description="Create a dealer or customer record without leaving the list." desktopClassName="max-w-sm" mobileClassName="mobile-sheet-scroll">
        <div className="space-y-3">
          <div><Label>Name<span className="ml-0.5 text-destructive">*</span></Label><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" /></div>
          <div><Label>Phone</Label><Input className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit number" maxLength={10} inputMode="numeric" /></div>
          <div>
            <Label>Type<span className="ml-0.5 text-destructive">*</span></Label>
            <Select value={partyType} onValueChange={(v) => setPartyType(v as any)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Dealer">Dealer</SelectItem><SelectItem value="Customer">Customer</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>City</Label><Input className="mt-1" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City name" /></div>
          <div><Label>Notes</Label><Textarea className="mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Optional..." /></div>
          <Button className="w-full" onClick={handleAddParty} disabled={addParty.isPending}>{addParty.isPending ? "Adding..." : "Add Party"}</Button>
        </div>
      </ResponsiveOverlay>

      {isMobile && (
        <MobileStickyAction>
          <Button className="w-full rounded-2xl py-6" onClick={() => setDialogOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Add Party
          </Button>
        </MobileStickyAction>
      )}
    </div>
  );
}
