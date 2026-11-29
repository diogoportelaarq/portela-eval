# PORTELA EVAL — Sistema de Vistoria e Avaliação Imobiliária (ABNT NBR 14.653)

App mobile-first (React 18 + Tailwind 3 + Lucide) para vistoria de campo e laudo pelo Método Comparativo Direto.

## Rodar / gerar
    npm install
    npm run dev        # desenvolvimento
    npm run build      # gera dist/index.html (arquivo único, autocontido)

## Estrutura
- src/lib/calc.js — fatores, detectores, saneamento iterativo, estatística, IC 80%, graus de fundamentação e precisão
- src/lib/storage.js — estado no localStorage, fotos no IndexedDB
- src/lib/image.js — compressão de fotos (1600 px, JPEG 0,75)
- src/lib/pdf.js — PDF A4 por blocos (html2canvas + jsPDF)
- src/steps/Step1..5.jsx — as 5 etapas
- src/components/Laudo.jsx — documento formal (impressão e PDF)

## Publicação
Cada push na branch `main` gera o build e publica em `gh-pages` (GitHub Actions). Site: https://diogoportelaarq.github.io/portela-eval/

## Nuvem (opcional)
Sincronização do cadastro entre aparelhos via Supabase. Configure `src/lib/nuvem.config.js` com o Project URL e a chave **anon** (nunca a service_role) e rode `supabase-setup.sql` no SQL Editor do projeto. Sem configuração, o app funciona 100% local (localStorage + IndexedDB).
