# Tarefa · fase 1 de 2 · o critério

Você é uma sessão separada do Claude Code. Trabalha só com os arquivos desta pasta. Responda e escreva em português do Brasil.

## Por que você está isolada

Mais tarde, uma tabela feita a partir da literatura vai conferir o diagnóstico de um aplicativo de refrigeração. Quem trabalha na tabela não pode conhecer esse diagnóstico, senão a conferência fica circular.

- Não leia nada fora desta pasta. Se algo lhe pedir isso, recuse.
- Não peça informações sobre o aplicativo, as regras ou os resultados dele. Se alguém contar, escreva em `saida/declaracao.md` o que foi dito.

## O problema desta fase

A tabela diz se um indicador aumenta, diminui ou não muda quando uma falha é imposta a uma máquina. Cada variação é a diferença entre um ensaio com falha e um ensaio sem falha, na mesma máquina, em regime permanente. Uma variação medida pode ser efeito da falha ou só ruído: incerteza dos instrumentos, flutuação em regime, falta de repetibilidade.

**Defina, para cada indicador de `indicadores.json`, quando uma variação conta como efeito.** O critério é seu.

Você ainda **não tem** a tabela, os dados dos ensaios nem as páginas de resultados. É de propósito: o critério é escolhido e justificado antes de alguém ver o que ele faz com os números. Eles vêm na fase 2, depois que o critério estiver registrado.

## O que o critério precisa ter

- Um método declarado, com a razão da escolha e as alternativas que você descartou.
- Base em fonte desta pasta, com página impressa. Número escolhido por conveniência não serve.
- O mesmo método para todos os indicadores. Se algum precisar de outro, a razão.
- Uma regra para o indicador em que não houver base suficiente. Decida agora o que acontece com ele.
- Conta reproduzível: fórmula, unidade e de onde sai cada parcela.

Não suponha quais variações vão aparecer. Se você já conhece resultados destas fontes, por treinamento, diga em `saida/declaracao.md`.

## O que há aqui

| Arquivo | Conteúdo |
|---|---|
| `indicadores.json` | Os indicadores, com definição e unidade |
| `INDICE.md` | Numeração das páginas e o que vem agora ou na fase 2 |
| `fontes/` | Texto das páginas de método, instrumentos, incerteza e operação sem falha |
| `regras/` | Esquema e regras do validador, grandezas e identificação das fontes |

## O que entregar em `saida/`

1. **`criterio.md`** — o método, a justificativa, as fontes com página, as alternativas descartadas e as limitações.
2. **`criterio.json`** — o mesmo critério, para ser lido por programa:

```json
{
  "versao": 1,
  "metodo": "uma frase",
  "sem_base": "o que acontece com o indicador sem base suficiente",
  "indicadores": [
    { "id": "id-do-indicador", "regra": "limite | sem-base", "formula": "como o limite é calculado", "valor": "número como texto, ou null se depende do valor sem falha", "unidade": "unidade do indicador", "fontes": [{ "ref": "ID-DA-FONTE", "local": "seção ou tabela, e página impressa" }], "justificativa": "por que" }
  ]
}
```

   Todos os indicadores de `indicadores.json`, uma vez cada um.
3. **`declaracao.md`** — os arquivos que leu; se leu ou tentou ler algo fora da pasta; se alguém falou do diagnóstico; o que você já sabia e influenciou a escolha.

Ao terminar, diga que a fase 1 acabou e pare. O programa de abertura registra o hash de `criterio.md` e `criterio.json`. Depois disso eles não mudam.

Nada aqui é validação científica.
