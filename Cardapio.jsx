// ATENÇÃO: tela NÃO reconstruída do original (cardapio-Duq5mwxS.js não foi enviado).
// Versão funcional escrita do zero: cadastro/edição do cardápio, com foto.
// Entidade MenuItem: { name, price, category, available, image }
import { useState, useEffect, useCallback, cloneElement } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "./base44Client.js";
import { formatCurrency } from "./format.js";
import { parsePrice, cn } from "./utils.js";
import { ImageField, Thumb } from "./ImageField.jsx";
import { useAdmin, ADMIN_MSG } from "./admin.js";
import { Button, Input, Label, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui.jsx";

const EMPTY = { name: "", price: "", category: "", available: true, image: "" };

function ItemDialog({ trigger, item, onSaved }) {
  const admin = useAdmin();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const editing = Boolean(item?.id);

  useEffect(() => {
    if (open) setForm(item ? { ...EMPTY, ...item, price: String(item.price).replace(".", ",") } : EMPTY);
  }, [open, item]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const data = {
      name: form.name.trim(),
      price: parsePrice(form.price),
      category: form.category.trim(),
      available: form.available,
      image: form.image || "",
    };
    if (!data.name || saving) return;
    setSaving(true);
    try {
      // foto nova (ainda não enviada): vira arquivo no servidor, ou fica no aparelho no modo local
      if (data.image.startsWith("data:")) data.image = await base44.uploadImage(data.image);
      if (editing) await base44.entities.MenuItem.update(item.id, data);
      else await base44.entities.MenuItem.create(data);
    } catch (err) {
      toast.error(err.message || "Não foi possível salvar.");
      setSaving(false);
      return;
    }
    setSaving(false);
    toast.success(editing ? "Item atualizado" : "Item adicionado");
    setOpen(false);
    onSaved();
  }

  async function remove() {
    if (!window.confirm(`Excluir "${item.name}" do cardápio?`)) return;
    try {
      await base44.entities.MenuItem.delete(item.id);
    } catch (err) {
      toast.error(err.message || "Não foi possível excluir.");
      return;
    }
    setOpen(false);
    onSaved();
  }

  // Cardápio (cadastrar, editar, excluir, trocar foto): só administrador
  if (!admin) return cloneElement(trigger, { onClick: () => toast.error(ADMIN_MSG) });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? "Editar item" : "Novo item"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <ImageField value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} />
          <div className="space-y-1.5"><Label htmlFor="m-name">Nome</Label><Input id="m-name" value={form.name} onChange={set("name")} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="m-price">Preço (R$)</Label><Input id="m-price" inputMode="decimal" value={form.price} onChange={set("price")} placeholder="0,00" required /></div>
            <div className="space-y-1.5"><Label htmlFor="m-cat">Categoria</Label><Input id="m-cat" value={form.category} onChange={set("category")} placeholder="Bebidas" /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.available} onChange={set("available")} /> Disponível</label>
          <DialogFooter>
            <Button type="submit" disabled={!form.name.trim() || saving}>{saving ? "Salvando…" : "Salvar"}</Button>
            {editing && <Button type="button" variant="danger" onClick={remove}>Excluir item</Button>}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Cardapio() {
  const [items, setItems] = useState(null);
  const load = useCallback(async () => {
    try {
      const r = await base44.entities.MenuItem.list({ sort: "name", limit: 500 });
      setItems(r.items);
    } catch {
      setItems((prev) => prev ?? []);
    }
  }, []);
  useEffect(() => { load(); return base44.subscribe(load); }, [load]);

  const groups = (items ?? []).reduce((acc, i) => {
    const k = i.category || "Sem categoria";
    (acc[k] ??= []).push(i);
    return acc;
  }, {});

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Casa</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Cardápio</h1>
        </div>
        <ItemDialog onSaved={load} trigger={<Button><Plus className="mr-1.5 h-4 w-4" />Novo item</Button>} />
      </div>

      {items && !items.length && (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <p className="font-display text-xl">Cardápio vazio</p>
          <p className="mt-1 text-sm text-muted-foreground">Cadastre os itens para lançá-los nas comandas.</p>
        </div>
      )}

      {Object.entries(groups).map(([cat, list]) => (
        <section key={cat} className="mt-10">
          <h2 className="font-display text-2xl tracking-tight">{cat}</h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
            {list.map((i, idx) => (
              <ItemDialog
                key={i.id}
                item={i}
                onSaved={load}
                trigger={
                  <button className={cn("flex w-full items-center gap-4 px-5 py-3 text-left", idx > 0 && "border-t border-border/70", !i.available && "opacity-50")}>
                    <Thumb src={i.image} size="h-14 w-14" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{i.name}{!i.available && " · indisponível"}</span>
                    <span className="font-display tabular-nums">{formatCurrency(i.price)}</span>
                  </button>
                }
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
