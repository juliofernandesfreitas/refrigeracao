# Relógio longe do celular: testes no celular, caminho próprio pela internet e modo econômico

Situação: **aprovado pelo técnico em 25/12/2026**, incluindo as regras do resultado do teste. Nada implementado ainda.

> **Mudança de 25/12/2026, pedida pelo técnico:** o teste de elevação do vácuo saiu do relógio (página, ajustes e motor).
> Ficam estanqueidade e vácuo. Onde este texto ainda fala em elevação ou em três testes, vale esta nota.

## Objetivo

O técnico quer acompanhar as leituras no relógio **mesmo longe do celular**, pelos dados móveis ou pelo Wi-Fi do
relógio, gastando pouca bateria. Hoje o sinal cai muito.

**Seria um fracasso:** aprovar um teste sem medição; mostrar leitura velha como atual; gastar mais bateria no uso perto
do celular do que hoje; qualquer pessoa conseguir ver ou comandar as leituras de outra.

**Fora do escopo:** ligar o relógio direto no instrumento por Bluetooth, tabela P×T no relógio, Tile e mostrador do
sistema, C++/NEON, comandar o alicate pelo relógio, mudança nos temas e nas 11 páginas atuais.

**Limite físico:** o celular fica perto do instrumento e com internet. É ele que recebe o Bluetooth do instrumento.

## Como é hoje (lido no código, não medido no aparelho)

- O celular manda `/refrigeracao/leituras` pela Data Layer: cerca de 1 s por Bluetooth, 2 s pela internet do Google.
- Testes, histórico e alertas rodam no relógio, alimentados pela tela (`MainActivity.kt`). Com a tela fechada, a leitura
  chega ao serviço, mas não entra no monitor. O estado fica só na memória.
- `Estanqueidade.tique` e `Elevacao.tique` usam a última leitura sem conferir a idade: sem sinal, podem aprovar.
- "Economia de energia" só muda o desenho (animação e ponteiro de segundos).

## Caminhos considerados

1. **Caminho próprio pela internet, com o do Google de reserva (escolhido pelo técnico).** Dá para registrar, reenviar e
   corrigir. Contra: mais trabalho e um serviço na internet para manter.
2. Só o caminho do Google (Data Layer). Já existe e não custa nada, mas atrasos e quedas ficam fora do nosso controle.

Onde rodar os testes (proposta apresentada ao técnico, sem objeção):

1. **No celular (proposta).** Está ao lado do instrumento, recebe todas as leituras e já tem serviço em primeiro plano. O
   relógio só mostra e comanda.
2. No relógio, em segundo plano. Gasta a bateria dele e cada queda de sinal vira buraco na medição.

## Desenho

### 1. Testes e alertas no celular

- Os três testes (estanqueidade, vácuo e elevação), os limites de alerta e o cronômetro deles passam para um módulo sem
  tela no celular, em TypeScript, alimentado pelas mesmas leituras da gravação.
- O relógio manda comandos (iniciar, pausar, retomar, zerar, mudar limite), cada um com identificador único: repetido
  não age duas vezes. O relógio só mostra "rodando" depois da confirmação do celular; sem ela, "não começou".
- O estado é gravado no celular a cada mudança e a cada 10 s de teste. Se o app do celular fechar e abrir, o teste volta
  e o tempo parado conta como falha de leitura.
- Regras do resultado (**minha proposta, para o técnico conferir**):
  - Falha de leitura: mais de 5 s sem leitura nova do instrumento.
  - No fim do tempo sem leitura atual, espera até 2 min por uma. Sem ela: **inconclusivo**.
  - Falhas somando mais de 10 % do tempo do teste: **inconclusivo**.
  - Uma leitura real que comprove a reprovação vale sempre: **reprovado**, mesmo com falhas.
  - Queda entre celular e relógio **não** afeta o resultado.
- O resultado leva o tempo medido, o número de falhas e a maior delas.
- Limites e durações já escolhidos no relógio são copiados para o celular na primeira ligação.
- Celular com versão antiga: o relógio pede para atualizar o app, em vez de rodar o teste sozinho.

### 2. Os três caminhos

Ordem: **Bluetooth**, depois **caminho próprio**, depois **Google**.

- Toda mensagem leva número de sequência e hora da medição. O relógio aceita só a mais nova, venha de onde vier, e mostra
  a idade ("há 3 s") quando for pela internet. Velha demais: `--`.
- O celular só envia pela internet quando o relógio está fora do Bluetooth **e** pediu leituras ou há teste rodando.
- Sem internet no relógio: "sem sinal, teste segue no celular", se havia teste rodando na última notícia.
- Reconexão com espera crescente, sem insistir quando não há rede.

**Serviço:** Firebase, do Google.
- Leitura ao vivo: Realtime Database, guardando só o **último estado**, sem histórico, apagado ao fim do uso.
- Avisos (alerta e fim de teste): Firebase Cloud Messaging com prioridade alta, que é o meio recomendado para acordar o
  relógio. Prioridade alta não garante entrega na hora. O envio sai de uma função do site na Netlify, porque precisa de
  credencial que não pode ir no APK.
- Uso estimado: cerca de 0,7 MB por hora de conteúdo a cada 2 s (400 bytes por mensagem), mais o custo da conexão.
- O plano gratuito limita o Realtime Database a 100 conexões simultâneas. A cota de transferência e as condições atuais
  dos planos serão conferidas na página oficial antes de criar o projeto. Sem cartão cadastrado.

**Segurança.** O repositório é público, então nada nele serve como segredo (nem a chave do porteiro).
- O pareamento acontece uma vez, perto, pela Data Layer: o celular cria um par com identificador aleatório e autoriza
  a conta anônima do relógio.
- As regras do banco só deixam ler e gravar quem está autorizado naquele par. A função de avisos confere o mesmo.
- Vão só leituras, estado do teste e identificador do par. Nada de nome, cliente, endereço ou localização.
- A credencial do servidor fica só nas variáveis da Netlify.

### 3. Modo econômico

Usa a chave "Economia de energia" que já existe, desligada por padrão. O modo normal mantém os tempos de hoje.

| | Normal | Econômico |
|---|---|---|
| Perto (Bluetooth) | 1 s | 5 s |
| Longe (4G/Wi-Fi) | 2 s | 30 s |
| Tela apagada | teste segue no celular; avisos | só avisos, nenhuma conexão aberta |
| Desenho | como hoje | sem animação, fundo preto |

- Alerta e fim de teste saem na hora nos dois modos. Os testes não perdem precisão: o celular mede sempre no ritmo normal.
- O limite de "sem sinal" acompanha o ritmo combinado: três envios perdidos, no mínimo 5 s perto e 15 s longe.
- Os tempos são ponto de partida; mudam conforme a medição no relógio.

### 4. Alicate amperímetro no relógio (pedido do técnico em 25/12/2026)

O celular já lê o alicate, mas não manda ao relógio. A leitura passa a ir junto com a do manifold e a do vacuômetro, pelos
mesmos caminhos e com as mesmas regras de idade.

- Página nova "Alicate", depois de Temperaturas, em todos os temas: valor, unidade e função, com mínimo e máximo.
- Mostra o que o alicate estiver medindo (corrente, tensão, resistência...), e não só corrente. HOLD, REL, sobrecarga (OL),
  borne errado e bateria fraca aparecem escritos: valor congelado nunca parece ao vivo.
- Só leitura: trocar função ou escala continua no celular e no aparelho.

### 5. Registro das quedas

Celular e relógio registram cada queda: trecho (instrumento → celular ou celular → relógio), caminho em uso, início e
duração. O registro do relógio vai para o celular quando houver ligação e pode ser exportado. É ele que vai dizer por
que o sinal cai hoje; a causa ainda não é conhecida.

## Ordem de entrega

1. Testes no celular, resultado "inconclusivo", leitura do alicate e registro das quedas, usando os caminhos que já existem.
2. Caminho próprio pela internet.
3. Modo econômico.
4. Medição no relógio: bateria por hora, atraso e reconexão, em cada modo.

Cada entrega funciona sozinha e vai para o aparelho antes da próxima.

## Como conferir

- Testes automáticos: falha no meio, no fim e acima de 10 %; app fechado durante o teste; comando repetido; mensagem fora
  de ordem; troca entre os três caminhos; regras do banco recusando quem não é do par.
- No aparelho: teste com o relógio em outro lugar pelo 4G; avião no relógio durante o teste e volta; tela apagada até o
  fim; bateria antes e depois de 1 h em cada modo.
- Nenhum ganho de bateria será anunciado sem essa medição.

## O que depende do técnico

- Criar o projeto no Firebase com a conta Google dele, antes da entrega 2 (passo a passo com imagens).
- Fazer as medições no relógio.

## Fica para quem implementar

Formato exato das mensagens (atualizar `relogio/PROTOCOLO.md`), forma de ler o banco no modo econômico (conexão curta ou
consulta) e organização dos arquivos.

## Fontes

- Limites do Realtime Database: https://firebase.google.com/docs/database/usage/limits
- Rede no relógio sem o celular: https://developer.android.com/training/wearables/data/network-access
- Prioridade dos avisos: https://firebase.google.com/docs/cloud-messaging/android-message-priority
