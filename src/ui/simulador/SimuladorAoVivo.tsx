/**
 * Simulador ao vivo: o circuito acompanha as leituras do manifold Elitech pelo Bluetooth, a cada segundo.
 * Usa o mesmo motor do modo Diagnóstico (o cenário sai das leituras) e o equipamento do perfil escolhido.
 * O que o manifold não mede (pinça desligada, leituras extras) vem do que já está digitado no Diagnóstico.
 */
import { useMemo } from 'preact/hooks';
import type { Config } from '../config';
import { calcularResultado, OBRIGATORIOS, type Campos } from '../leituras';
import { camposDoManifold, conectarManifold, useManifoldAoVivo } from '../ManifoldBluetooth';
import { temBluetooth } from '../../bluetooth/plugin';
import { idDoFluido } from '../../foto/visor';
import { Icone } from '../comp/Icone';
import { useSimulatorViewModel, circuitoDoDiagnostico } from './SimulatorViewModel';
import { EscolhaVetDiagnostico, PainelSimulador } from './SimulatorScreen';

const NOME_CAMPO: Record<string, string> = {
  pBaixa: 'pressão de baixa', tSuccao: 'temperatura de sucção (pinça da baixa)',
  pAlta: 'pressão de alta', tLiquido: 'temperatura do líquido (pinça da alta)',
};

export function SimuladorAoVivo({ cfg, leituras }: { cfg: Config; leituras: Campos }) {
  const bt = useManifoldAoVivo();
  const [vm, despachar] = useSimulatorViewModel();
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const aoVivo = bt.estado === 'lendo' && bt.leitura ? camposDoManifold(bt.leitura, cfg) : null;
  const campos: Campos = aoVivo ? { ...leituras, ...aoVivo } : leituras;
  // Só precisa das leituras (o cenário do circuito sai delas); o motor de hipóteses de falha não é chamado aqui.
  const r = aoVivo ? calcularResultado(cfg, perfil, campos, {}, null, false) : null;
  const chave = JSON.stringify(r?.l ?? null);
  const circuito = useMemo(() => (r ? circuitoDoDiagnostico(perfil, r.l, cfg.compressor, vm.vetDiagnostico) : null),
    [chave, perfil.id, perfil.expansao, perfil.comReservatorio, cfg.compressor, vm.vetDiagnostico]);
  const fluidoManifold = bt.leitura ? idDoFluido(bt.leitura.fluido) : null;
  const ocupado = bt.reconectando || bt.estado === 'procurando' || bt.estado === 'conectando' || bt.estado === 'iniciando';
  const faltam = OBRIGATORIOS.filter((o) => !(campos[o.k] ?? '').trim()).map((o) => NOME_CAMPO[o.k] ?? o.k);

  if (!temBluetooth()) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Ao vivo precisa do app com Bluetooth</h2>
        <p class="nota">Instale o APK 0.1.40 ou mais novo para ler o manifold pelo Bluetooth.</p>
      </section>
    );
  }

  return (
    <section class="cartao simulador-cartao" aria-label="Simulador ao vivo">
      {bt.estado === 'lendo'
        ? <p class="bt-ao-vivo" role="status"><span class="bt-ponto" aria-hidden="true" />Ao vivo do {bt.aparelho ?? 'manifold'} · {perfil.nome} · {cfg.fluido}</p>
        : (
          <div class="simulador-aovivo-conectar">
            {ocupado
              ? <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />Conectando ao manifold…</p>
              : (
                <>
                  {bt.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{bt.erro}</p>}
                  <p class="nota">Conecte o manifold Elitech e o circuito acompanha as pressões e temperaturas a cada segundo.</p>
                  <button type="button" class="botao botao-principal" onClick={conectarManifold}><Icone nome="bluetooth" />Conectar ao manifold</button>
                </>
              )}
          </div>
        )}

      {fluidoManifold && fluidoManifold !== cfg.fluido && (
        <p class="nota" role="note">O manifold está em {fluidoManifold} e o app em {cfg.fluido}. O cálculo usa {cfg.fluido}; troque o fluido no Diagnóstico se for o caso.</p>
      )}

      {aoVivo && !circuito && (
        <p class="nota" role="status">Falta {faltam.join(' e ')}. Ligue a pinça no manifold ou digite no Diagnóstico.</p>
      )}

      {perfil.expansao === 'vet' && <EscolhaVetDiagnostico vm={vm} despachar={despachar} />}

      {circuito && (
        <PainelSimulador estado={circuito.estado} acessorios={circuito.acessorios} vm={vm} despachar={despachar} cfg={cfg} modo="diagnostico" />
      )}
    </section>
  );
}
