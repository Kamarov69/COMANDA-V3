// Sessão de administrador: o PIN fica só na memória (ao fechar o app, volta a travar).
import { useEffect, useState } from "react";

export const ADMIN_MSG = "Ação não permitida, contate o administrador 79-996581279";

let pin = "";
export const getAdminPin = () => pin;
export const isAdmin = () => Boolean(pin);

export function setAdminSession(p) {
  pin = p || "";
  window.dispatchEvent(new Event("admin-change"));
}

export function useAdmin() {
  const [v, setV] = useState(isAdmin());
  useEffect(() => {
    const f = () => setV(isAdmin());
    window.addEventListener("admin-change", f);
    return () => window.removeEventListener("admin-change", f);
  }, []);
  return v;
}
