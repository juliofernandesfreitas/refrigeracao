# Matriz de compatibilidade e arquitetura

Versão 0.1, 09/12/2026. Fontes verificadas listadas no fim. "Local" significa que a primeira abertura funciona sem internet no próprio Galaxy.

## Legenda

- **Funciona hoje**: leitor integrado e testado neste APK.
- **Local, planejado**: existe leitor que roda no Android, sem custo de licença; falta integrar.
- **Local, licença paga**: existe SDK para Android, mas exige assinatura comercial.
- **Exige conversão**: não há leitor para Android; precisa de conversão no seu PC ou em serviço online (sempre com sua autorização).

## Matriz

| Grupo | Formato | Leitor / conversor | Versões verificadas | O que preserva | 1ª abertura offline? | Situação |
|---|---|---|---|---|---|---|
| Pranchas | PDF vetorial e escaneado | `PdfRenderer` do Android (PDFium do sistema) | PDF 1.x / 2.0 (motor do sistema) | Folhas, vetores nítidos em qualquer zoom, texto pesquisável (API 35+). Não expõe camadas (OCG) nem objetos vetoriais para encaixe | Sim | **Funciona hoje** |
| Imagens | JPG, PNG | Decodificador do Android | — | Imagem; medição só por calibração | Sim | **Funciona hoje** |
| Imagens | TIFF (inclusive multipágina) | libtiff (NDK) ou Apache Commons Imaging | — | Páginas, resolução | Sim | Local, planejado |
| CAD 2D/3D | DXF | Leitor próprio em Kotlin (formato aberto) ou ODA Drawings | ASCII R12–2018 | Camadas, textos, cotas, blocos, unidades ($INSUNITS), geometria para encaixe | Sim | Local, planejado (gratuito) |
| CAD 2D/3D | DWG | **ODA Drawings SDK** (tem build Android) | AutoCAD R12 até 2025 (AC1032) | 100% dos dados, camadas, xrefs, layouts; objetos especializados exigem extensões (Civil, Map, Mechanical) | Sim | Local, licença paga (US$ 3.000 + US$ 2.250/ano) |
| CAD 2D/3D | DWG (alternativa) | LibreDWG | Leitura de todas as versões desde 0.13 | Geometria e camadas; cobertura de objetos menor | Sim | Local, gratuito mas **GPLv3** (ok para uso pessoal; impede vender o app fechado) |
| CAD 2D/3D | DWF / DWFx | ODA Drawings SDK | — | Folhas e geometria publicadas | Sim | Local, licença paga (mesma do DWG) |
| CAD 2D/3D | DGN | ODA Drawings SDK (exemplo `OdaAndroidDgnApp`) | V7 e V8 | Níveis, referências | Sim | Local, licença paga (mesma do DWG) |
| BIM | IFC | web-ifc nativo C++ (MPL-2.0) ou IfcOpenShell (LGPL) | IFC2x3, IFC4, IFC4x3 | Geometria, pavimentos, propriedades (Psets), tipos | Sim | Local, planejado (gratuito) |
| BIM | Revit RVT / RFA | ODA BimRv **não tem versão mobile** (FAQ da ODA). Autodesk APS Model Derivative aceita RVT (não RFA) | RVT 2011+ (ODA) | Pela APS: geometria + propriedades em SVF2 | **Não** | Exige conversão (no PC via Revit→IFC/NWC, ou APS online) |
| Coordenação | Navisworks NWD / NWC | ODA BimNv (só desktop/web); APS aceita NWD e NWC | 2016–2026 completo (ODA) | Hierarquia, geometria, propriedades | **Não** | Exige conversão |
| Coordenação | NWF | Só referencia outros arquivos; não contém geometria própria | — | Lista de vínculos | — | Mostrar os arquivos vinculados que faltam |
| 3D | GLB / glTF 2.0 (com .bin e texturas externas) | Google Filament + gltfio (Apache 2.0) | glTF 2.0 | Malhas, materiais PBR, texturas, hierarquia, nomes, `extras` (propriedades) | Sim | **Funciona hoje** |
| 3D | OBJ + MTL + texturas, FBX, STL | Assimp (BSD-3) convertendo para glTF no próprio aparelho | FBX binário 7.x, OBJ, STL ASCII/binário | Geometria, materiais, texturas, hierarquia | Sim | Local, planejado (gratuito) |
| 3D | SketchUp SKP | SketchUp C API só existe para Windows/macOS; APS aceita SKP | — | Pela APS: geometria, camadas (tags), componentes | **Não** | Exige conversão (no PC ou APS) |
| Mecânico | STEP / STP, IGES / IGS | Open CASCADE (LGPL 2.1 com exceção), compila para Android | AP203/AP214/AP242; IGES 5.3 | Montagem, nomes, cores, B-Rep exato (medição exata em arestas) | Sim | Local, planejado (gratuito) |
| Mecânico | SolidWorks SLDPRT / SLDASM | Sem leitor livre. APS converte para SVF2/OBJ; ODA "MCAD Files" custa US$ 25.000+ | — | Geometria e árvore pela APS | **Não** | Exige conversão (exportar STEP no SolidWorks é o caminho gratuito) |
| Nuvem de pontos | E57 | libE57Format (Boost) | ASTM E2807 | Pontos, cor, intensidade, várias estações | Sim | Local, planejado (gratuito) |
| Nuvem de pontos | LAS / LAZ | LASzip (Apache 2.0 desde 2022) | LAS 1.0–1.4 | Pontos, classes, cor | Sim | Local, planejado (gratuito) |
| Nuvem de pontos | ReCap RCP / RCS | Reality Solutions SDK só Windows (ADN); APS não aceita | — | — | **Não** | Exige conversão (exportar E57 no ReCap) |

## O que custa dinheiro (nada foi contratado)

1. **ODA (DWG, DXF, DWF, DGN no celular):** associação Commercial US$ 3.000 inicial e US$ 2.250/ano. Revit (BimRv) e Navisworks (BimNv) são extensões de US$ 6.250 que exigem a associação Sustaining (US$ 7.500) e mesmo assim não rodam no Android. Alternativa sem custo para DWG: LibreDWG (GPLv3) ou pedir DXF ao cliente.
2. **Autodesk APS Model Derivative (RVT, NWD, NWC, SKP, SLDPRT, DWG, IFC):** nível gratuito com limite mensal de traduções; acima disso cobra em tokens Flex. O valor por tradução não estava legível na página de preços, então precisa ser confirmado antes de qualquer uso. A saída é SVF2, que ainda precisa ser convertida para glTF para abrir no app. **Envia o arquivo do cliente para a nuvem da Autodesk**: só com sua autorização explícita a cada envio.
3. **Alternativa sem custo e sem nuvem para BIM proprietário:** converter no seu PC com o software de origem (Revit→IFC ou NWC, Navisworks→NWD exportado como FBX, SketchUp→glTF/OBJ, SolidWorks→STEP, ReCap→E57) e abrir o resultado no app.

## Arquitetura recomendada

- **App nativo Kotlin**, Android Views sem bibliotecas extras de interface (menos dependências, inicialização rápida). minSdk 30, compileSdk/targetSdk 35. Só arm64-v8a no APK final.
- **Núcleo de leitores plugáveis (`FormatRegistry`)**: cada formato declara extensões, assinatura binária (magic bytes), grupo, situação (funciona / planejado / licença / conversão) e as dependências externas que ele exige. A interface só anuncia como compatível o que tem leitor funcional.
- **2D**: `PdfRenderer` do sistema. Prancha base renderizada uma vez; durante o gesto a GPU só transforma o bitmap (barato a 120 Hz); ao parar, a área visível é renderizada de novo na resolução exata da tela, então texto e cotas ficam nítidos em qualquer zoom. Futuramente o DXF/DWG usa um renderizador vetorial próprio (OpenGL ES) com encaixe em vértices.
- **3D**: Google Filament (OpenGL ES 3 por padrão; Vulkan disponível para comparar na Adreno). Seleção por toque com `View.pick`, propriedades do `extras` do glTF, ocultar/isolar. Formatos BIM/CAD convertidos para glTF + um arquivo de propriedades, sempre no mesmo visualizador.
- **Leitores nativos futuros (NDK/C++)**: Open CASCADE (STEP/IGES), web-ifc (IFC), Assimp (OBJ/FBX/STL), libE57Format/LASzip (nuvens), ODA se for contratado. Todos convertem para o modelo interno, preservando unidades de origem para medição.
- **Armazenamento**: todo arquivo recebido é copiado para o app (links de WhatsApp e e-mail expiram). "Recentes" fica no cache (o Android pode limpar). "Disponibilizar para a obra" confere espaço livre, copia para armazenamento permanente, resolve todas as referências, grava um manifesto com tamanho e SHA-256 e relê tudo antes de mostrar "Disponível offline".
- **Desempenho**: medidor embutido (FPS médio, p95 do tempo de quadro, engasgos, resolução efetiva) com registro em CSV e no logcat (`VPerf`), separando emulador e aparelho físico.

## Fontes consultadas (09/12/2026)

- ODA Drawings SDK (formatos, versões DWG, plataformas Android): https://www.opendesign.com/products/drawings
- ODA FAQ Android/iOS (exemplos DWG/DGN em Android; BIM sem versão mobile): https://www.opendesign.com/faq/android-and-ios
- ODA preços e extensões: https://www.opendesign.com/pricing
- ODA BimRv: https://www.opendesign.com/products/bimrv · ODA BimNv: https://www.opendesign.com/products/bimnv
- Autodesk APS, traduções suportadas: https://aps.autodesk.com/en/docs/model-derivative/v2/supported-translations
- Autodesk APS, modelo de cobrança: https://aps.autodesk.com/blog/aps-business-model-evolution
- SketchUp SDK sem versão mobile: https://forums.sketchup.com/t/android-and-ios-sdk-for-sketch-up-file/170710
- ReCap Reality Solutions SDK (Windows, ADN): https://help.autodesk.com/cloudhelp/ENU/Reality-Capture/files/Product_Overview/recap_sdk.html
- LASzip Apache 2.0: https://metadata.ftp-master.debian.org/changelogs/main/l/laszip/unstable_copyright
- LibreDWG: https://en.wikipedia.org/wiki/LibreDWG
- web-ifc (MPL-2.0, build C++ nativo): https://github.com/ThatOpen/engine_web-ifc
- Open CASCADE no Android: https://dev.opencascade.org/doc/overview/html/samples_java_android_occt.html
- Android PDF (PdfRenderer API 35, pesquisa de texto): https://developer.android.com/develop/ui/views/layout/pdf/pdf-viewer
- Filament (notas de versão): https://github.com/google/filament/blob/main/RELEASE_NOTES.md
