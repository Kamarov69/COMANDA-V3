import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import Layout from "./Layout.jsx";
import ComandasHome from "./ComandasHome.jsx";
import Cardapio from "./Cardapio.jsx";
import ComandaDetalhe from "./ComandaDetalhe.jsx";
import Conta from "./Conta.jsx";

// HashRouter: necessário dentro do WebView do Capacitor (sem servidor para rotas).
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<ComandasHome />} />
          <Route path="cardapio" element={<Cardapio />} />
          <Route path="comandas/:comandaId" element={<ComandaDetalhe />} />
          <Route path="conta" element={<Conta />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toaster position="top-center" />
    </HashRouter>
  );
}
