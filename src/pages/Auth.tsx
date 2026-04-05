import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowRight, KeyRound, Smartphone } from "lucide-react";

export default function Auth() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Password reset link sent! Check your email.");
        setMode("login");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Logged in successfully!");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Check your email to confirm your account!");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.12),_transparent_35%),linear-gradient(180deg,hsl(var(--background)),hsl(var(--muted))/0.45)] px-4 py-8 sm:flex sm:items-center sm:justify-center">
      <Card className="mx-auto w-full max-w-md rounded-[28px] border-border/80 shadow-xl shadow-slate-200/50">
        <CardHeader className="space-y-4 px-6 pt-8 text-center sm:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            {mode === "forgot" ? <KeyRound className="h-7 w-7" /> : <Smartphone className="h-7 w-7" />}
          </div>
          <div>
            <CardTitle className="text-3xl tracking-tight">MobileShop Manager</CardTitle>
            <CardDescription className="mt-2 text-sm">
              {mode === "login" ? "Sign in fast and get straight to inventory, sales, and returns." : mode === "signup" ? "Create your account to start running the shop on mobile." : "Enter your email and we will send a reset link."}
            </CardDescription>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-muted/50 p-1 text-xs font-medium">
            <button type="button" className={`rounded-xl px-3 py-2 ${mode === "login" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`} onClick={() => setMode("login")}>Sign In</button>
            <button type="button" className={`rounded-xl px-3 py-2 ${mode === "signup" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`} onClick={() => setMode("signup")}>Sign Up</button>
            <button type="button" className={`rounded-xl px-3 py-2 ${mode === "forgot" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`} onClick={() => setMode("forgot")}>Reset</button>
          </div>
        </CardHeader>
        <CardContent className="px-6 pb-8 sm:px-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" inputMode="email" className="h-11 rounded-xl" />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} className="h-11 rounded-xl" />
              </div>
            )}
            <Button type="submit" className="h-11 w-full rounded-xl" disabled={loading}>
              {loading ? "Please wait..." : mode === "login" ? "Sign In" : mode === "signup" ? "Create Account" : "Send Reset Link"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          {mode === "login" && (
            <div className="mt-4 rounded-2xl bg-muted/40 p-3 text-center text-xs text-muted-foreground">
              Use your registered email to open the dashboard, inventory, and sales workflows.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
