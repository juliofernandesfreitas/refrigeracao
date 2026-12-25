import { comCaminho } from './caminhos';
import { useEffect, useState } from 'preact/hooks';
import { equalizar, type Achado } from '../core/equalizacao';
import type { Perfil } from '../core/perfis';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, Selecao, fmt } from './campos';
import { Expansivel } from './comp/Expansivel';
import { Icone } from './comp/Icone';
import type { Campos } from './leituras';
import { linhaSat } from './satLinha';
import { CATALOGO_VAZIO, lerCatalogo, montarEntrada, type Catalogo } from './equalizar';

const CHAVE = 'refrigeracao.equalizar.v1';

function useCatalogo(): [Catalogo, (f: (c: Catalogo) => Catalogo) => void] {
  const [c, setC] = useState<Catalogo>(() => {
    try { return lerCatalogo(localStorage.getItem(CHAVE)); } catch { return CATALOGO_VAZIO; }
  });
  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify(c)); } catch { /* vale até fechar */ } }, [c]);
  return [c, setC];
}

interface Props {
  cfg: Config;
  perfil: Perfil;
  leituras: Campos;
  setLeituras: (f: (x: Campos) => Campos) => void;
}

function CartaoAchado({ a, aberto }: { a: Achado; aberto: boolean }) {
  return (
    <section class={`cartao equal-achado equal-${a.nivel}`}>
      <h3 class="cartao-titulo"><Icone nome="alerta" tamanho={18} /> {a.titulo}</h3>
      <ul class="novidade-itens">{a.evidencias.map((t) => <li>{t}</li>)}</ul>
      <Expansivel titulo="O que ajustar" aberto={aberto}>
        <ol class="passos passos-numerados">{a.acoes.map((t) => <li>{t}</li>)}</ol>
      </Expansivel>
    </section>
  );
}

export function Equalizar({ cfg, perfil, leituras, setLeituras }: Props) {
  const [cat, setCat] = useCatalogo();
  const u = UNIDADES.find((x) => x.id === cfg.unidade)!;
  const set = (k: string) => (v: string) => setLeituras((x) => ({ ...x, [k]: v }));
  const setC = (k: keyof Catalogo) => (v: string) => setCat((c) => ({ ...c, [k]: v }));
  const entrada = montarEntrada(cfg, leituras, cat);
  const r = entrada ? equalizar(perfil, entrada) : null;
  const cap = r?.capacidades;
  const un = cat.unidade === 'kW' ? 'kW' : 'BTU/h';
  const emUn = (kw: number | null) => kw === null ? '—' : cat.unidade === 'kW' ? fmt(kw, 1) : fmt(kw * 3412.14, 0);

  return (
    <>
      <p class="introducao">Confere se o compressor, o condensador, o evaporador e a expansão combinam entre si. Se um deles não acompanha os outros, o app aponta qual é e sugere o ajuste. {comCaminho('Usa as mesmas leituras do Diagnóstico.')}</p>
      <ol class="passos passos-numerados">
        <li>Com a máquina estável (10 a 20 minutos ligada), anote as pressões de baixa e de alta e as temperaturas da sucção e da linha de líquido.</li>
        <li>Meça o ar que entra no evaporador e o ar que entra no condensador, este à sombra. Sem essas duas medidas o app não calcula o DTD nem o CTOA.</li>
        <li>Se tiver o catálogo das peças, informe as capacidades para o app comparar uma com a outra. Esse passo é opcional.</li>
      </ol>
      <Cartao titulo={comCaminho('Leituras (as mesmas do Diagnóstico)')}>
        <div class="lado-campos">
          <CampoNumero rotulo="Pressão de baixa" unidade={u.rotulo} valor={leituras.pBaixa ?? ''} onValor={set('pBaixa')} negativo={false} rodape={linhaSat(cfg, leituras.pBaixa ?? '', 'baixa')} />
          <CampoNumero rotulo="Temp. sucção" unidade="°C" valor={leituras.tSuccao ?? ''} onValor={set('tSuccao')} rodape="" />
          <CampoNumero rotulo="Pressão de alta" unidade={u.rotulo} valor={leituras.pAlta ?? ''} onValor={set('pAlta')} negativo={false} rodape={linhaSat(cfg, leituras.pAlta ?? '', 'alta')} />
          <CampoNumero rotulo="Temp. líquido" unidade="°C" valor={leituras.tLiquido ?? ''} onValor={set('tLiquido')} rodape="" />
          <CampoNumero rotulo="Ar de retorno (ou câmara)" unidade="°C" valor={leituras.tArRetorno ?? ''} onValor={set('tArRetorno')} />
          <CampoNumero rotulo="Ar de entrada do condensador" unidade="°C" valor={leituras.tArCondensador ?? ''} onValor={set('tArCondensador')} />
          {perfil.expansao !== 'capilar' && <CampoNumero rotulo="Saída do evaporador" unidade="°C" valor={leituras.tSaidaEvap ?? ''} onValor={set('tSaidaEvap')} />}
        </div>
      </Cartao>

      <Expansivel titulo="Capacidades de catálogo (opcional)" resumo={cat.capCompressor ? 'preenchido' : undefined}>
        <p class="nota">Valores do fabricante na condição de trabalho (mesma evaporação e condensação). Sem eles a análise usa só DTD, CTOA, SA e SR.</p>
        <Selecao rotulo="Unidade de capacidade" valor={cat.unidade} opcoes={[{ id: 'kW', nome: 'kW' }, { id: 'btuh', nome: 'BTU/h' }]}
          onValor={(v) => setCat((c) => ({ ...c, unidade: v }))} />
        <div class="lado-campos">
          <CampoNumero rotulo="Compressor: capacidade" unidade={un} valor={cat.capCompressor} onValor={setC('capCompressor')} negativo={false} />
          <CampoNumero rotulo="Compressor: potência elétrica" unidade="kW" valor={cat.potencia} onValor={setC('potencia')} negativo={false} ajuda="Sem ela, estimada pelo COP" />
          <CampoNumero rotulo="Evaporador: capacidade" unidade={un} valor={cat.capEvaporador} onValor={setC('capEvaporador')} negativo={false} />
          <CampoNumero rotulo="Evaporador: DT do catálogo" unidade="K" valor={cat.dtEvaporador} onValor={setC('dtEvaporador')} negativo={false} ajuda="Ar de entrada − evaporação" />
          <CampoNumero rotulo="Condensador: calor rejeitado" unidade={un} valor={cat.capCondensador} onValor={setC('capCondensador')} negativo={false} />
          <CampoNumero rotulo="Condensador: DT do catálogo" unidade="K" valor={cat.dtCondensador} onValor={setC('dtCondensador')} negativo={false} ajuda="Condensação − ar de entrada" />
          <CampoNumero rotulo="Válvula ou orifício: capacidade" unidade={un} valor={cat.capExpansao} onValor={setC('capExpansao')} negativo={false} />
        </div>
        <p class="nota">Envelope de aplicação do compressor (catálogo):</p>
        <div class="lado-campos">
          <CampoNumero rotulo="Evaporação mínima" unidade="°C" valor={cat.tEvapMin} onValor={setC('tEvapMin')} />
          <CampoNumero rotulo="Evaporação máxima" unidade="°C" valor={cat.tEvapMax} onValor={setC('tEvapMax')} />
          <CampoNumero rotulo="Condensação máxima" unidade="°C" valor={cat.tCondMax} onValor={setC('tCondMax')} />
        </div>
      </Expansivel>

      {!r && <p class="nota">Preencha as quatro leituras do manifold para ver a análise.</p>}
      {r && (
        <>
          <section class="painel-resultado painel-simples" aria-live="polite">
            <div class="painel-numeros">
              <span><small>Evaporação</small>{fmt(r.calculos.tEvap)} °C</span>
              <span><small>Condensação</small>{fmt(r.calculos.tCondOrvalho)} °C</span>
              <span><small>DTD</small>{fmt(r.calculos.dtd)} K</span>
              <span><small>CTOA</small>{fmt(r.calculos.ctoa)} K</span>
              <span><small>Razão de compressão</small>{fmt(r.razaoCompressao)}</span>
            </div>
          </section>
          {r.calculos.avisosLeitura.map((a) => <p class="alerta atencao"><Icone nome="alerta" />{a}</p>)}

          {r.veredito === 'equilibrado' && (
            <div class="veredito ok"><span class="veredito-icone"><Icone nome="ok" espessura={3} /></span>
              <div><h2>Sistema equilibrado</h2><p>Evaporador, condensador e expansão trabalham dentro das faixas do tipo de sistema escolhido.</p></div></div>
          )}
          {r.veredito === 'incompleto' && (
            <p class="alerta atencao"><Icone nome="alerta" />Faltam dados para concluir: {r.faltam.join('; ')}.</p>
          )}
          {r.veredito === 'desequilibrado' && r.faltam.length > 0 && (
            <p class="nota">Para uma análise mais completa, informe: {r.faltam.join('; ')}.</p>
          )}
          {r.achados.map((a, i) => <CartaoAchado a={a} aberto={i === 0} />)}

          {cap && cap.compressor !== null && (
            <Cartao titulo="Balanço de capacidades">
              <dl class="grandezas">
                <div class="grandeza"><dt>Compressor</dt><dd>{emUn(cap.compressor)} {un}</dd></div>
                <div class="grandeza"><dt>Calor a rejeitar (compressor + motor)</dt><dd>{emUn(cap.rejeicaoNecessaria)} {un}</dd></div>
                {cap.evaporadorProjeto !== null && <div class="grandeza"><dt>Evaporador no DTD de projeto</dt><dd>{emUn(cap.evaporadorProjeto)} {un} · {fmt((cap.relEvap ?? 0) * 100, 0)}%</dd></div>}
                {cap.condensadorProjeto !== null && <div class="grandeza"><dt>Condensador no CTOA de projeto</dt><dd>{emUn(cap.condensadorProjeto)} {un} · {fmt((cap.relCond ?? 0) * 100, 0)}%</dd></div>}
                {cap.expansao !== null && <div class="grandeza"><dt>Válvula ou orifício</dt><dd>{emUn(cap.expansao)} {un} · {fmt((cap.relExp ?? 0) * 100, 0)}%</dd></div>}
              </dl>
              <p class="nota">Percentuais em relação ao compressor (evaporador e válvula) ou ao calor a rejeitar (condensador). Faixa de equilíbrio, a confirmar: evaporador 85 a 130%, condensador 95 a 150%, válvula 100 a 200%.</p>
            </Cartao>
          )}
        </>
      )}
      <p class="nota centro">Análise provável. Regras de campo a confirmar; a decisão final é do técnico.</p>
    </>
  );
}
