# Parecer: um aplicativo, várias experiências

30/12/2026. Estudo pedido pelo Júlio antes de qualquer mudança no aplicativo. Nada daqui foi implementado em produção. O que está marcado como **medido** foi medido no protótipo, num Chromium sem placa de vídeo; o que está marcado como **estimativa** é julgamento técnico.

## Conclusão

**É viável, com uma condição: só a tela de medir muda de modo a modo.** As outras funções continuam únicas, compartilhadas, vestidas com as mesmas cores e letras. Se cada modo tivesse a sua versão das 37 funções, seriam mais de 400 telas para manter, e eu não recomendaria.

**Recomendação:** adotar a ideia em etapas, começando por três modos (Instrumentação, Supervisório e Foco) e medindo o uso antes de trazer os demais.

## O que já ajuda no aplicativo atual

- **As conexões e a gravação vivem fora das telas** (`ManifoldBluetooth.tsx`, `VacuometroTesto.tsx`, `AlicateBluetooth.tsx`, `gravacoes.ts`). Trocar de modo desmonta a tela, não a conexão.
- **O atendimento em andamento já é guardado** (`refrigeracao.andamento.v1`), assim como configuração, cadastro e agenda.
- **Já existe carregamento sob demanda**, no simulador (`simulador/adiado.tsx`), que serve de modelo e funciona offline.
- **As contas de tela já são separadas do desenho** (`leituras.ts`, `manifold/contas.ts`).

## O que atrapalha

- `App.tsx` (710 linhas) mistura estado, histórico do Voltar e duas organizações de navegação. É o ponto mais delicado.
- São 11 temas, e 3 famílias (New, Manifold e Central) mudam a estrutura das telas por condições espalhadas.
- Cerca de 570 cores fixas fora dos tokens e 300 KB de estilos.

## Caminhos considerados

| Caminho | Vantagem | Problema |
|---|---|---|
| Cada experiência como mais um tema, como hoje | Pouca mudança inicial | Repete o que já pesa: condições espalhadas e CSS sobre CSS |
| Um aplicativo por experiência | Isolamento total | Dados, Bluetooth e atualização duplicados |
| **Casca única com módulos de medir** (recomendado) | Uma lógica, vários desenhos | Exige separar a casca do `App.tsx` antes |

## Arquitetura proposta

```
Núcleo científico · Bluetooth · gravação · dados          (não muda)
        ↓
Sessão: leitura, fluido, unidade, pausa, grandeza em foco  (uma fonte só)
        ↓
Casca: Voltar, modo atual, busca, avisos, alertas          (uma só)
        ↓                                   ↓
Módulo de medir (um por versão,       Demais funções
carregado sob demanda)                (uma implementação só)
        ↓                                   ↓
Tokens: cores, letra, ícones, movimento  (uma tabela por identidade)
```

**Contrato do módulo de medir.** Recebe a sessão e as ações (abrir valor, abrir função, pausar, trocar fluido). Não faz conta, não guarda leitura, não fala com o Bluetooth e não conhece os outros módulos.

**Regras que evitam duplicação**
1. Conta, faixa e situação de cada grandeza vêm prontas da sessão. No protótipo, os doze desenhos usam a mesma função `ler()`.
2. A posição de cada tela é guardada por chave (`useGuardado`): ao voltar a um modo, tudo está onde ficou.
3. A grandeza em foco é comum: sair do Foco no sub-resfriamento abre a Órbita na linha de líquido.
4. Alertas críticos são da casca, nunca do módulo, para aparecerem iguais em qualquer modo.

**Identidade.** O protótipo tem as duas opções, para comparar: cada modo com as próprias cores e letra, ou identidade única. Recomendo a **única como padrão**: cores, letra, ícones e situações iguais, com materiais próprios só no instrumento (latão, esmalte, cobre, desenho do ciclo). Sem isso, o usuário parece trocar de aplicativo a cada modo.

## Avaliação dos modos

| Modo | Versões | Parecer |
|---|---|---|
| Instrumentação | A1, A2 | Manter. É o mais próximo do manifold e o de menor custo. |
| Supervisório | C1, C2, H | Manter. C2 como padrão; C1 como opção leve. H só abre quando pedida, pelo custo do 3D. |
| Foco | I1, I2 | Manter. É o mais barato e o que mais ajuda à distância. |
| Científico | B, J | Boa segunda etapa. B para trabalho; J como leitura visual do ciclo. |
| Personalizado | F | Segunda etapa. É o mais caro de manter: cada bloco novo precisa funcionar em todos os tamanhos. |
| Engenharia | E | Segunda etapa. Pode nascer como um espaço pronto do Personalizado, em vez de um modo próprio. |
| Atendimento | D | Repensar. A sequência Chegar, Medir, Entender, Agir e Registrar é fluxo de trabalho, não aparência. Pode envolver qualquer modo: no "Medir" entraria a experiência escolhida. |

A sua divisão em sete modos funciona no protótipo. Minhas duas ressalvas são essas: **Atendimento cabe melhor como fluxo por cima dos modos**, e **Engenharia como espaço pronto do Personalizado**. Isso deixaria cinco modos.

## Medidas do protótipo

| Item | Medido |
|---|---|
| Troca de modo até aparecer | 20 a 45 ms (mediana de cinco trocas por modo) |
| Abrir o 3D da H | cerca de 970 ms, com desenho por software; com placa de vídeo deve cair, a confirmar |
| Memória após 35 trocas | 9,5 MB antes e depois, sem crescimento |
| 3D da H | cerca de 64 mil triângulos e 4 chamadas por quadro; nenhum quadro com câmera e leitura paradas |
| Código das doze versões, compactado | 2 a 12 KB cada; 22 KB a mais para o 3D da H |
| Fontes das dez famílias | cerca de 660 KB; a identidade única precisa de uma, com cerca de 100 KB |
| Estado mantido entre os sete modos | fluido, unidade, leitura parada, grandeza em foco e posição |

O custo de várias experiências **não está no tamanho nem na troca**; está em manter e testar cada desenho. Com carregamento sob demanda, o modo que não é usado quase não pesa.

## Custo de manter (estimativa)

| Mudança futura | Com casca única | Com cada modo fazendo tudo |
|---|---|---|
| Função nova | 1 lugar | até 12 lugares |
| Mudança de faixa ou fórmula | 1 lugar | 1 lugar |
| Grandeza nova na tela de medir | até 12 desenhos | até 12 desenhos |
| Conferência antes de publicar | 12 telas × 2 temas × 2 tamanhos de letra | mais de 400 telas × 2 × 2 |

Mesmo no caminho recomendado, 12 desenhos dão 48 capturas por publicação. Só é sustentável com conferência automática por imagem, como a usada aqui, dentro da CI.

## Riscos

| Risco | Como tratar |
|---|---|
| Quebrar o Voltar do Android e os links externos ao separar a casca | Fazer primeiro essa separação, sem mudança visual, com teste e aparelho |
| Alerta crítico sumir num modo com menos informação | Alertas na casca, com teste em todos os modos |
| Usuário se perder entre modos | Um seletor sempre no mesmo lugar; o aplicativo nunca troca de modo sozinho |
| D e J gastarem bateria | Reduzir o movimento quando a leitura estabiliza; medir no S25 Ultra |
| 3D não abrir em aparelho antigo | Cair na C2 com aviso |
| Convivência com os 11 temas | Os modos entram como opção; nenhum tema sai antes da sua decisão |

## Etapas propostas

| Etapa | Entrega | Complexidade |
|---|---|---|
| 0 | Teste do protótipo no S25 Ultra; escolha dos modos e da identidade | Baixa |
| 1 | Separar casca e sessão do `App.tsx`, sem mudar nada na tela | Alta, é a de maior risco |
| 2 | Tokens da identidade única e conferência por imagem na CI | Média |
| 3 | Primeiro modo (Instrumentação), como opção experimental | Média |
| 4 | Supervisório e Foco | Média |
| 5 | Demais funções com a identidade única, grupo a grupo | Alta, é a mais longa |
| 6 | Científico e Personalizado; decisão sobre os 11 temas | Média |

Cada etapa pede autorização própria e pode ser a última: o aplicativo fica inteiro ao fim de qualquer uma.

## Quando eu não seguiria

- Se os testes em campo mostrarem que você usa sempre o mesmo modo. Nesse caso, vale mais aplicar uma identidade só, com a I2 como tela de foco.
- Se a etapa 1 mostrar que o Voltar ou os links não se separam com segurança.

## Decisões que são suas

1. Identidade única ou uma por modo.
2. Sete modos, ou cinco com as duas ressalvas acima.
3. Quais três modos vêm primeiro.
