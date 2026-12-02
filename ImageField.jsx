// Foto dos itens do cardápio: escolher da galeria/câmera, reduzir e exibir.
import { useRef, useState } from "react";
import { Camera, ImagePlus, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "./base44Client.js";
import { Button, Label } from "./ui.jsx";
import { cn } from "./utils.js";

// Reduz a foto no próprio aparelho (lado maior 640px, JPEG) antes de salvar/enviar.
export function compressImage(file, max = 640, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; // PNG transparente fica com fundo branco
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Não foi possível ler essa imagem."));
    };
    img.src = objectUrl;
  });
}

// Miniatura quadrada (com ícone quando o item não tem foto)
export function Thumb({ src, size = "h-12 w-12" }) {
  return (
    <div className={cn("shrink-0 overflow-hidden rounded-xl bg-muted", size)}>
      {src ? (
        <img src={base44.imageSrc(src)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-muted-foreground/60">
          <UtensilsCrossed className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

// Campo do formulário: value = URL da foto ou data URL (ainda não enviada)
export function ImageField({ value, onChange }) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      onChange(await compressImage(file));
    } catch (err) {
      toast.error(err.message || "Não foi possível usar essa foto.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <Label>Foto</Label>
      <div className="flex items-center gap-3">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted">
          {value ? (
            <img src={base44.imageSrc(value)} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <ImagePlus className="h-7 w-7" />
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1 px-3 py-2" disabled={busy} onClick={() => cameraRef.current?.click()}>
              <Camera className="mr-1.5 h-4 w-4" />Câmera
            </Button>
            <Button type="button" variant="outline" className="flex-1 px-3 py-2" disabled={busy} onClick={() => galleryRef.current?.click()}>
              <ImagePlus className="mr-1.5 h-4 w-4" />Galeria
            </Button>
          </div>
          {busy && <p className="text-xs text-muted-foreground">Processando foto…</p>}
          {value && !busy && (
            <Button type="button" variant="ghost" className="py-1.5 text-danger" onClick={() => onChange("")}>
              Remover foto
            </Button>
          )}
        </div>
        <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={pick} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      </div>
    </div>
  );
}
