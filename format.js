// ATENÇÃO: o arquivo original (format-vthg2vL6.js) não foi enviado.
// Estas funções foram reescritas a partir do uso na tela inicial.
// Premissa: cada item de comanda tem { name, price, qty }.
const TZ = "America/Fortaleza";

export const sumItems = (items = []) =>
  items.reduce((t, i) => t + (Number(i.price) || 0) * (Number(i.qty) || 1), 0);

export const countItems = (items = []) =>
  items.reduce((t, i) => t + (Number(i.qty) || 1), 0);

export const formatCurrency = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

export const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) : "";

export const formatToday = () =>
  new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });

// YYYY-MM-DD no fuso de Fortaleza
export const toLocalDay = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ }) : "";
