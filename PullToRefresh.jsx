import { useRef, useState } from "react";

// Puxar para atualizar (simplificado).
export default function PullToRefresh({ onRefresh, children }) {
  const startY = useRef(null);
  const [busy, setBusy] = useState(false);

  return (
    <div
      onTouchStart={(e) => { startY.current = window.scrollY <= 0 ? e.touches[0].clientY : null; }}
      onTouchEnd={async (e) => {
        if (startY.current == null) return;
        const dy = e.changedTouches[0].clientY - startY.current;
        startY.current = null;
        if (dy > 90 && !busy) {
          setBusy(true);
          try { await onRefresh(); } finally { setBusy(false); }
        }
      }}
    >
      {busy && <p className="pb-3 text-center text-xs text-muted-foreground">Atualizando…</p>}
      {children}
    </div>
  );
}
