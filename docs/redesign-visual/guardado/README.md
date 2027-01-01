# Guardado: Científico, Personalizado e Montar a minha

Parado até o Júlio mandar (01/01/2027). **Nada daqui entra no aplicativo.**

- `b.tsx` (Isoterma), `j.tsx` e `orbita.ts` (Órbita): telas do modo Científico já adaptadas à sessão real, sem conferência na tela.
- `montagem.ts`, `paletas.ts` e `estilo/`: partes do Personalizado (F) e de Montar a minha. As telas deles ainda estão só em `prototipo/`.
- `ligacao.patch`: como os sete modos se ligavam ao aplicativo. Serve de referência; não aplicar direto, porque Foco e 3D já entraram por outro caminho.
- `fontes/`: letras que esses modos usam, com as licenças.

Ao retomar: no F, trocar `document.elementsFromPoint` pelo da raiz do módulo, que fica em Shadow DOM.
