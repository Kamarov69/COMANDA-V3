// Reconstruído de _authed-BiNBVRJg.js (tela inicial "Comandas").
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, ArrowUpRight } from "lucide-react";
import { base44 } from "./base44Client.js";
import { cn } from "./utils.js";
import PullToRefresh from "./PullToRefresh.jsx";
import { Button, Input, Label, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui.jsx";
import { sumItems, countItems, formatTime, formatCurrency, formatToday, toLocalDay } from "./format.js";

// ---------- Card de comanda aberta ----------
function ComandaCard({ comanda }) {
  const items = comanda.items || [];
  const count = countItems(items);

  return (
    <Link
      to={`/comandas/${comanda.id}`}
      className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition duration-300 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-[0_18px_40px_-30px_hsl(215_28%_17%/0.35)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Aberta às {formatTime(comanda.opened_at)}
          </p>
          <h3 className="mt-1.5 font-display text-2xl leading-tight tracking-tight">
            {comanda.label}
          </h3>
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>

      <div className="mt-7 flex items-end justify-between border-t border-border/70 pt-3">
        <span className="text-xs text-muted-foreground">
          {count} {count === 1 ? "item" : "itens"} · {comanda.guests}{" "}
          {comanda.guests === 1 ? "pessoa" : "pessoas"}
        </span>
        <span className="font-display text-xl tabular-nums">
          {formatCurrency(sumItems(items))}
        </span>
      </div>
    </Link>
  );
}

// ---------- Resumo (3 cards no topo) ----------
function Summary({ openCount, openTotal, closedTotal }) {
  const stats = [
    { label: "Comandas abertas", value: String(openCount) },
    { label: "Em aberto", value: formatCurrency(openTotal) },
    { label: "Fechado hoje", value: formatCurrency(closedTotal) },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-border bg-card px-5 py-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{s.label}</p>
          <p className="mt-1.5 font-display text-2xl tabular-nums">{s.value}</p>
        </div>
      ))}
    </div>
  );
}

// ---------- Lista "Fechadas hoje" ----------
function ClosedToday({ comandas }) {
  if (!comandas.length) return null;

  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl tracking-tight">Fechadas hoje</h2>
      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        {comandas.map((c, i) => (
          <Link
            key={c.id}
            to={`/comandas/${c.id}`}
            className={cn("flex items-center gap-4 px-5 py-3.5 hover:bg-muted/50", i > 0 && "border-t border-border/70")}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{c.label}</p>
              <p className="text-xs text-muted-foreground">
                Fechada às {formatTime(c.closed_at)} · {c.payment_method}
              </p>
            </div>
            <span className="font-display tabular-nums">{formatCurrency(sumItems(c.items))}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ---------- Diálogo "Nova comanda" ----------
function NewComandaDialog({ trigger, onCreated }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [guests, setGuests] = useState("2");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    const name = label.trim();
    if (!name) return;

    setOpen(false);
    try {
      const comanda = await base44.entities.Comanda.create({
        label: name,
        guests: Number(guests) || 1,
        status: "open",
        items: [],
        opened_at: new Date().toISOString(),
      });
      setLabel("");
      setGuests("2");
      toast.success("Comanda aberta");
      onCreated
        ? onCreated(comanda)
        : navigate(`/comandas/${comanda.id}`);
    } catch {
      toast.error("Não foi possível abrir a comanda.");
      setOpen(true);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Nova comanda</DialogTitle>
          <DialogDescription>
            Identifique a mesa ou o cliente para começar a lançar os itens.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="comanda-label">Mesa ou cliente</Label>
            <Input
              id="comanda-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Mesa 08, Balcão · Ana"
              autoFocus
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="comanda-guests">Pessoas</Label>
            <Input
              id="comanda-guests"
              type="number"
              min="1"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!label.trim()} className="w-full rounded-full">
              Abrir comanda
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Página ----------
export default function ComandasHome() {
  const [comandas, setComandas] = useState(null); // null = carregando

  const load = useCallback(async () => {
    try {
      const res = await base44.entities.Comanda.list({ sort: "-created_date", limit: 100 });
      setComandas(res.items ?? []);
    } catch {
      setComandas((prev) => prev ?? []);
    }
  }, []);

  useEffect(() => { load(); return base44.subscribe(load); }, [load]);

  const all = comandas ?? [];
  const today = toLocalDay(new Date().toISOString());

  const open = all.filter((c) => c.status === "open");
  const closedToday = all.filter((c) => c.status === "closed" && toLocalDay(c.closed_at) === today);

  const openTotal = open.reduce((sum, c) => sum + sumItems(c.items), 0);
  const closedTotal = closedToday.reduce((sum, c) => sum + sumItems(c.items), 0);

  return (
    <PullToRefresh onRefresh={load}>
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Salão</p>
            <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Comandas</h1>
            <p className="mt-2 text-sm text-muted-foreground first-letter:uppercase">
              {formatToday()}
            </p>
          </div>
          <NewComandaDialog
            trigger={
              <Button className="rounded-full">
                <Plus className="mr-1.5 h-4 w-4" />
                Nova comanda
              </Button>
            }
          />
        </div>

        <div className="mt-8">
          <Summary openCount={open.length} openTotal={openTotal} closedTotal={closedTotal} />
        </div>

        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl tracking-tight">Abertas agora</h2>
            <span className="text-xs text-muted-foreground">{open.length} no salão</span>
          </div>

          {comandas === null ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
              ))}
            </div>
          ) : open.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {open.map((c) => <ComandaCard key={c.id} comanda={c} />)}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <p className="font-display text-xl">Nenhuma comanda aberta</p>
              <p className="mt-1 text-sm text-muted-foreground">Abra uma comanda quando a mesa chegar.</p>
            </div>
          )}
        </section>

        <ClosedToday comandas={closedToday} />
      </div>
    </PullToRefresh>
  );
}
