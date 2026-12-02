# COMANDAS+ON

App de comandas (React + Vite + Tailwind) empacotado como APK com Capacitor.

## Dois modos
- **Somente neste aparelho** (padrão): dados salvos no próprio celular.
- **Computador central**: vários aparelhos usam os mesmos dados, em tempo real.
  Configure na aba **Conta** do app (endereço do servidor + PIN).
  O servidor está no pacote `servidor-comandas.zip` (veja o LEIA-ME dele).

## Gerar o APK
Pelo GitHub: aba **Actions → Build APK → Run workflow**; baixe `comandas-apk` em *Artifacts*.

## Arquivos
- `ComandasHome.jsx` – reconstruída do bundle original
- `Cardapio.jsx`, `ComandaDetalhe.jsx` – escritas do zero (originais não enviados)
- `ImageField.jsx` – foto dos itens do cardápio (câmera/galeria, reduzida no aparelho)
- `Conta.jsx` – configuração do servidor e backup
- `base44Client.js` – camada de dados (modo local e modo servidor)
- `admin.js` – sessão de administrador (PIN só na memória)

## Administrador
Aba **Conta → Administrador**. No modo servidor o PIN é o `ADMIN_PIN` do `iniciar.bat` (padrão 4321 — troque!); no modo local você cria um PIN no aparelho.
Libera: cadastrar/editar/excluir itens do cardápio (e fotos), excluir comanda, editar preço/quantidade de itens lançados, reabrir comanda fechada, restaurar backup/apagar dados (modo local).
No modo servidor o próprio servidor recusa essas ações sem o PIN de admin.

## Ícone do app
`icon.png` é a arte do ícone. O workflow roda `gerar_icones.py` para criar todos os tamanhos do Android. Para trocar o ícone, substitua `icon.png`.

## Estrutura no GitHub
Todos os arquivos ficam na raiz do repositório, exceto `build-apk.yml`, que precisa estar em `.github/workflows/build-apk.yml`.
