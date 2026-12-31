import { useEffect, useState } from 'preact/hooks';
import type { SituacaoTeste } from '../core/testesCampo';
import { testesDoRelogio } from '../relogio/ponte';
import type { EstadoTestesPacote } from '../relogio/testes';
import { NOME_TRECHO, quedasEmCsv, quedasGuardadas, resumoQuedas, type Queda } from '../relogio/quedas';
import { Icone } from './comp/Icone';
import { entregarCsv } from './entregarCsv';

const DIA_MS = 24 * 3_600_000;

/** 75 s → "1 min 15 s", sem quebrar no meio da linha. */
export const duracao = (ms: number): string => partes(ms).replace(/ /g, '\u00a0');

function partes(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  if (min < 60) return s % 60 ? `${min} min ${s % 60} s` : `${min} min`;
  return min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
}

const SITUACAO: Record<SituacaoTeste['estado'], string> = {
  pronto: 'parado', rodando: 'andando', pausado: 'pausado', aprovado: 'aprovado', reprovado: 'reprovado', inconclusivo: 'faltou leitura',
};
const textoTeste = (s: SituacaoTeste) => (s.estado === 'pronto' ? SITUACAO.pronto : `${s.semLeitura ? 'andando, sem leitura' : SITUACAO[s.estado]} · ${duracao(s.decorridoMs)}`);

/** Os testes comandados pelo relógio (rodam aqui no celular) e as quedas de sinal das últimas 24 h. */
export function RegistroRelogio() {
  const [testes, setTestes] = useState<EstadoTestesPacote | null>(testesDoRelogio);
  const [quedas, setQuedas] = useState<Queda[]>(quedasGuardadas);
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    const t = setInterval(() => { setTestes(testesDoRelogio()); setQuedas(quedasGuardadas()); }, 1000);
    return () => clearInterval(t);
  }, []);
  const resumo = resumoQuedas(quedas, Date.now() - DIA_MS);

  return (
    <>
      {testes && (
        <section class="cartao">
          <h2 class="cartao-titulo">Testes</h2>
          <p class="nota">Você comanda pelo relógio, mas o teste roda aqui no celular: segue mesmo se o relógio perder o sinal. Deixe o app aberto.</p>
          <dl class="sobre-dados">
            <div class="sobre-dado"><dt>Estanqueidade</dt><dd>{textoTeste(testes.estanqueidade)}</dd></div>
            <div class="sobre-dado"><dt>Vácuo</dt><dd>{textoTeste(testes.vacuo)}</dd></div>
          </dl>
        </section>
      )}
      <section class="cartao">
        <h2 class="cartao-titulo">Quedas de sinal</h2>
        <p class="nota">{resumo.length ? 'Últimas 24 horas. Se os dois trechos caem na mesma hora, quem parou foi o app do celular.' : 'Nenhuma queda nas últimas 24 horas.'}</p>
        {resumo.length > 0 && (
          <dl class="sobre-dados">
            {resumo.map((r) => (
              <div class="sobre-dado" key={r.trecho}>
                <dt>{NOME_TRECHO[r.trecho]}</dt>
                <dd>{r.vezes} {r.vezes === 1 ? 'queda' : 'quedas'} · {r.vezes > 1 ? 'até ' : ''}{duracao(r.maiorMs)}</dd>
              </div>
            ))}
          </dl>
        )}
        {quedas.length > 0 && (
          <button type="button" class="botao botao-secundario" onClick={() => void entregarCsv(quedasEmCsv(quedas), 'quedas-de-sinal.csv', 'Quedas de sinal').then(setAviso)}>
            <Icone nome="enviar" />Compartilhar
          </button>
        )}
        {aviso && <p class="nota" role="status">{aviso}</p>}
      </section>
    </>
  );
}
