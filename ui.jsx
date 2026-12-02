import { createContext, useContext, cloneElement } from "react";
import { createPortal } from "react-dom";
import { cn } from "./utils.js";

export function Button({ className, variant = "default", ...props }) {
  const v = {
    default: "bg-primary text-primary-foreground hover:opacity-90",
    outline: "border border-border bg-card hover:bg-muted",
    ghost: "hover:bg-muted",
    danger: "border border-danger/40 text-danger hover:bg-danger/10",
  }[variant];
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium transition disabled:pointer-events-none disabled:opacity-50",
        v,
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none focus:border-foreground/40",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }) {
  return <label className={cn("text-sm font-medium", className)} {...props} />;
}

// ---- Dialog simples (sem dependências) ----
const Ctx = createContext(null);

export function Dialog({ open, onOpenChange, children }) {
  return <Ctx.Provider value={{ open, onOpenChange }}>{children}</Ctx.Provider>;
}

export function DialogTrigger({ children }) {
  const { onOpenChange } = useContext(Ctx);
  return cloneElement(children, { onClick: () => onOpenChange(true) });
}

export function DialogContent({ className, children }) {
  const { open, onOpenChange } = useContext(Ctx);
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className={cn(
          "max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl sm:pb-6",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export const DialogHeader = ({ children }) => <div className="mb-4 space-y-1.5">{children}</div>;
export const DialogTitle = ({ className, children }) => <h2 className={cn("text-xl font-semibold", className)}>{children}</h2>;
export const DialogDescription = ({ children }) => <p className="text-sm text-muted-foreground">{children}</p>;
export const DialogFooter = ({ children }) => <div className="mt-2 flex flex-col gap-2">{children}</div>;
