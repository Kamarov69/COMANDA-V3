// Tela de configuração: conectar ao computador central ou usar só neste aparelho.
import { useState } from "react";
import { toast } from "sonner";
import { base44, getMode, getServerConfig, setServerConfig, normalizeUrl, testServer, serverUrl } from "./base44Client.js";
import { Button, Input, Label } from "./ui.jsx";
import { useAdmin, setAdminSession, isAdmin, ADMIN_MSG } from "./admin.js";

function AdminCard() {
  const admin = useAdmin();
  const [p, setP] = useState("");
  const [p2, setP2] = useState("");
  const [busy, setBusy] = useState(false);
  const setup = base44.admin.needsSetup();

  async function enter(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (setup) {
        if (p.length < 4) return toast.error("Use pelo menos 4 caracteres.");
        if (p !== p2) return toast.error("Os PINs não conferem.");
        await base44.admin.setup(p);
        setAdminSession(p);
        toast.success("PIN criado. Modo administrador ativo.");
      } else {
        if (!(await base44.admin.verify(p))) return toast.error("PIN de administrador incorreto.");
        setAdminSession(p);
        toast.success("Modo administrador ativo");
      }
      setP(""); setP2("");
    } catch (err) {
      toast.error(err.message || "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="font-display text-xl">Administrador</h2>
      {admin ? (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            Modo administrador ativo: dá para excluir comandas, editar preço/quantidade de itens lançados e reabrir contas fechadas. Trava sozinho ao fechar o app.
          </p>
          <Button variant="outline" className="mt-4 w-full" onClick={() => { setAdminSession(""); toast.message("Modo administrador desligado"); }}>
            Sair do modo administrador
          </Button>
        </>
      ) : (
        <form onSubmit={enter} className="mt-3 space-y-3">
          <p className="text-sm text-muted-foreground">
            {setup ? "Crie um PIN de administrador para este aparelho." : "Digite o PIN de administrador para liberar ações restritas."}
          </p>
          <Input type="password" value={p} onChange={(e) => setP(e.target.value)} placeholder="PIN de administrador" autoCapitalize="none" autoComplete="off" />
          {setup && <Input type="password" value={p2} onChange={(e) => setP2(e.target.value)} placeholder="Repita o PIN" autoCapitalize="none" autoComplete="off" />}
          <Button type="submit" className="w-full" disabled={busy || !p}>{busy ? "Verificando…" : setup ? "Criar PIN e entrar" : "Entrar como administrador"}</Button>
        </form>
      )}
    </div>
  );
}

export default function Conta() {
  const cfg = getServerConfig();
  const mode = getMode();
  const [url, setUrl] = useState(cfg?.url ?? "");
  const [pin, setPin] = useState(cfg?.pin ?? "");
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");

  async function connect(e) {
    e.preventDefault();
    const clean = normalizeUrl(url);
    if (!clean) return;
    setBusy(true);
    const r = await testServer(clean, pin);
    setBusy(false);
    if (!r.ok) return toast.error(r.error);
    setServerConfig({ url: clean, pin });
    toast.success("Conectado ao servidor");
    setTimeout(() => window.location.reload(), 600);
  }

  function useLocal() {
    if (!window.confirm("Usar somente neste aparelho? Os dados do servidor não serão exibidos aqui.")) return;
    setServerConfig({ local: true });
    window.location.reload();
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(base44.backup.export());
      toast.success("Backup copiado. Cole em um local seguro (e-mail, notas).");
    } catch {
      setText(base44.backup.export());
      toast.message("Copie o texto abaixo manualmente.");
    }
  };
  const restore = () => {
    if (!isAdmin()) return toast.error(ADMIN_MSG);
    try { base44.backup.import(text); toast.success("Dados restaurados"); setText(""); }
    catch { toast.error("Backup inválido."); }
  };
  const wipe = () => {
    if (!isAdmin()) return toast.error(ADMIN_MSG);
    if (window.confirm("Apagar TODAS as comandas e o cardápio deste aparelho?")) {
      base44.backup.clear();
      toast.success("Dados apagados");
    }
  };

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Configuração</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Conta</h1>

      <div className="mt-6 rounded-2xl border border-border bg-card px-5 py-4">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Modo atual</p>
        <p className="mt-1.5 font-display text-xl">
          {mode === "server" ? "Computador central" : "Somente neste aparelho"}
        </p>
        <p className="mt-1 break-all text-sm text-muted-foreground">
          {mode === "server" ? `Conectado a ${serverUrl}. Todos os aparelhos veem os mesmos dados.` : "Os dados não são compartilhados com outros aparelhos."}
        </p>
      </div>

      <AdminCard />

      <form onSubmit={connect} className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl">Conectar ao computador central</h2>
        <div className="space-y-1.5">
          <Label htmlFor="srv-url">Endereço do servidor</Label>
          <Input id="srv-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="192.168.0.10:3000" inputMode="url" autoCapitalize="none" autoCorrect="off" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="srv-pin">PIN</Label>
          <Input id="srv-pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="1234" autoCapitalize="none" />
        </div>
        <Button type="submit" className="w-full" disabled={busy || !url.trim()}>
          {busy ? "Testando…" : "Testar e conectar"}
        </Button>
        {mode === "server" && (
          <Button type="button" variant="outline" className="w-full" onClick={useLocal}>Usar somente neste aparelho</Button>
        )}
      </form>

      {mode === "local" && (
        <div className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-xl">Backup deste aparelho</h2>
          <Button variant="outline" className="w-full" onClick={copy}>Copiar backup</Button>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Cole aqui um backup para restaurar" rows={4} className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none" />
          <Button variant="outline" className="w-full" disabled={!text.trim()} onClick={restore}>Restaurar backup (admin)</Button>
          <Button variant="danger" className="w-full" onClick={wipe}>Apagar todos os dados (admin)</Button>
        </div>
      )}
    </div>
  );
}
