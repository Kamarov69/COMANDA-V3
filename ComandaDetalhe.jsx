// ATENÇÃO: tela NÃO reconstruída do original (comandas._comandaId-DWIn3Tbd.js não foi enviado).
// Versão funcional escrita do zero: lançar itens, ajustar quantidades e fechar a conta.
// Item da comanda: { id, menu_item_id, name, price, qty }
import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Minus, Plus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "./base44Client.js";
import { sumItems, formatCurrency, formatTime } from "./format.js";
import { uid, cn, parsePrice } from "./utils.js";
import { useAdmin } from "./admin.js";
import { Thumb } from "./ImageField.jsx";
import { Button, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui.jsx";

const PAYMENTS = ["Dinheiro", "Pix", "Cartão de crédito", "Cartão de débito"];

export default function ComandaDetalhe() {
  const { comandaId } = useParams();
  const navigate = useNavigate();
  const [comanda, setComanda] = useState(undefined); // undefined = carregando, null = não existe
  const [menu, setMenu] = useState([]);
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [payment, setPayment] = useState(PAYMENTS[1]);
  const admin = useAdmin();
  const [edit, setEdit] = useState(null); // item em edição (admin): { id, name, price, qty }

  const load = useCallback(async () => {
    try {
      setComanda(await base44.entities.Comanda.get(comandaId));
      setMenu((await base44.entities.MenuItem.list({ sort: "name", limit: 500 })).items);
    } catch { /* sem conexão: a faixa vermelha avisa */ }
  }, [comandaId]);
  useEffect(() => { load(); return base44.subscribe(load); }, [load]);

  if (comanda === undefined) return null;
  if (comanda === null)
    return (
      <div>
        <Link to="/" className="text-sm text-muted-foreground">← Voltar</Link>
        <p className="mt-6 font-display text-2xl">Comanda não encontrada</p>
      </div>
    );

  const isOpen = comanda.status === "open";
  const items = comanda.items ?? [];
  const total = sumItems(items);

  // Lançamentos são feitos pelo servidor (atômicos): dois aparelhos não se sobrescrevem.
  const run = async (fn) => {
    try {
      setComanda(await fn());
    } catch (e) {
      toast.error(e.message || "Não foi possível salvar.");
      load();
    }
  };

  const addItem = (m) => run(() => base44.entities.Comanda.addItem(comanda.id, m));
  const changeQty = (id, d) => run(() => base44.entities.Comanda.changeQty(comanda.id, id, d));

  const closeAccount = async () => {
    try {
      const fresh = await base44.entities.Comanda.get(comanda.id);
      if (!fresh || fresh.status !== "open") {
        toast.error("Esta conta já foi fechada em outro aparelho.");
        setCloseOpen(false);
        return load();
      }
      await base44.entities.Comanda.update(comanda.id, {
        status: "closed",
        closed_at: new Date().toISOString(),
        payment_method: payment,
      });
      toast.success("Conta fechada");
      navigate("/");
    } catch (e) {
      toast.error(e.message || "Não foi possível fechar a conta.");
    }
  };

  // ---- Ações do administrador (o servidor também confere o PIN) ----
  const saveEdit = async () => {
    const qty = Math.floor(Number(edit.qty));
    const price = parsePrice(edit.price);
    try {
      const fresh = await base44.entities.Comanda.get(comanda.id);
      if (!fresh) { toast.error("Comanda não encontrada."); setEdit(null); return navigate("/"); }
      const items = (fresh.items ?? [])
        .map((x) => (x.id === edit.id ? { ...x, price, qty: Number.isFinite(qty) ? qty : x.qty } : x))
        .filter((x) => x.qty > 0);
      setComanda(await base44.entities.Comanda.update(comanda.id, { items }));
      toast.success("Item atualizado");
      setEdit(null);
    } catch (e) {
      toast.error(e.message || "Não foi possível salvar.");
    }
  };

  const reopen = async () => {
    if (!window.confirm(`Reabrir a comanda "${comanda.label}"?`)) return;
    try {
      setComanda(await base44.entities.Comanda.update(comanda.id, { status: "open", closed_at: null, payment_method: null }));
      toast.success("Comanda reaberta");
    } catch (e) {
      toast.error(e.message || "Não foi possível reabrir.");
    }
  };

  const removeComanda = async () => {
    if (!window.confirm(`Excluir a comanda "${comanda.label}" (${formatCurrency(total)})? Isso não pode ser desfeito.`)) return;
    try {
      await base44.entities.Comanda.delete(comanda.id);
      toast.success("Comanda excluída");
      navigate("/");
    } catch (e) {
      toast.error(e.message || "Não foi possível excluir.");
    }
  };

  const available = menu.filter((m) => m.available !== false && m.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Comandas
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
            {isOpen ? `Aberta às ${formatTime(comanda.opened_at)}` : `Fechada às ${formatTime(comanda.closed_at)} · ${comanda.payment_method}`}
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">{comanda.label}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{comanda.guests} {comanda.guests === 1 ? "pessoa" : "pessoas"}</p>
        </div>
        {isOpen && <Button onClick={() => setAddOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Lançar item</Button>}
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
        {items.length ? items.map((i, idx) => (
          <div key={i.id} className={cn("flex items-center gap-3 px-5 py-3.5", idx > 0 && "border-t border-border/70")}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{i.name}</p>
              <p className="text-xs text-muted-foreground">{formatCurrency(i.price)} cada</p>
            </div>
            {isOpen ? (
              <div className="flex items-center gap-2">
                <button className="rounded-full border border-border p-1.5" onClick={() => changeQty(i.id, -1)} aria-label="Menos"><Minus className="h-4 w-4" /></button>
                <span className="w-6 text-center tabular-nums">{i.qty}</span>
                <button className="rounded-full border border-border p-1.5" onClick={() => changeQty(i.id, 1)} aria-label="Mais"><Plus className="h-4 w-4" /></button>
              </div>
            ) : <span className="text-sm text-muted-foreground">×{i.qty}</span>}
            <span className="w-24 text-right font-display tabular-nums">{formatCurrency(i.price * i.qty)}</span>
            {admin && (
              <button className="rounded-full border border-border p-1.5" aria-label="Editar item" onClick={() => setEdit({ id: i.id, name: i.name, price: String(i.price).replace(".", ","), qty: String(i.qty) })}>
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>
        )) : (
          <p className="px-6 py-12 text-center text-sm text-muted-foreground">Nenhum item lançado.</p>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Total</span>
        <span className="font-display text-3xl tabular-nums">{formatCurrency(total)}</span>
      </div>

      {isOpen && (
        <Button className="mt-6 w-full" disabled={!items.length} onClick={() => setCloseOpen(true)}>Fechar conta</Button>
      )}

      {admin && (
        <div className="mt-8 space-y-2 rounded-2xl border border-dashed border-border p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Administrador</p>
          {!isOpen && <Button variant="outline" className="w-full" onClick={reopen}>Reabrir comanda</Button>}
          <Button variant="danger" className="w-full" onClick={removeComanda}>Excluir comanda</Button>
        </div>
      )}

      {/* Editar item (admin) */}
      <Dialog open={Boolean(edit)} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar item</DialogTitle>
            <DialogDescription>{edit?.name}</DialogDescription>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium" htmlFor="e-price">Preço (R$)</label>
                  <Input id="e-price" inputMode="decimal" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium" htmlFor="e-qty">Quantidade</label>
                  <Input id="e-qty" inputMode="numeric" value={edit.qty} onChange={(e) => setEdit({ ...edit, qty: e.target.value })} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Quantidade 0 remove o item da comanda.</p>
            </div>
          )}
          <DialogFooter><Button onClick={saveEdit}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lançar item */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lançar item</DialogTitle>
            <DialogDescription>Toque para adicionar. Toque de novo para somar mais uma unidade.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Buscar no cardápio" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="mt-3 overflow-hidden rounded-2xl border border-border">
            {available.length ? available.map((m, idx) => (
              <button key={m.id} onClick={() => addItem(m)} className={cn("flex w-full items-center justify-between px-4 py-3 text-left text-sm", idx > 0 && "border-t border-border/70")}>
                <span className="flex min-w-0 items-center gap-3"><Thumb src={m.image} /><span className="truncate">{m.name}</span></span><span className="tabular-nums text-muted-foreground">{formatCurrency(m.price)}</span>
              </button>
            )) : <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nada encontrado. Cadastre itens na aba Cardápio.</p>}
          </div>
          <DialogFooter><Button onClick={() => setAddOpen(false)}>Concluir</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Fechar conta */}
      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fechar conta</DialogTitle>
            <DialogDescription>Total: {formatCurrency(total)}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENTS.map((p) => (
              <button key={p} onClick={() => setPayment(p)} className={cn("rounded-xl border px-3 py-3 text-sm", payment === p ? "border-primary bg-primary/10 text-primary" : "border-border")}>{p}</button>
            ))}
          </div>
          <DialogFooter><Button onClick={closeAccount}>Confirmar pagamento</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
