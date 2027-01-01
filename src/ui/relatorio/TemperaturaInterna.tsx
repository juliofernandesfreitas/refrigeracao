/**
 * Anotar à mão a temperatura interna. Com gravação em andamento entra nela; sem gravação, fica guardada
 * e entra na próxima visita salva.
 */
import { useState } from 'preact/hooks';
import { CampoNumero, fmt, lerNumero } from '../campos';
import { anotarTemperaturaCamara } from '../gravacoes';
import { anotarTemperatura, temperaturasPendentes, usarTemperaturas } from '../temperaturas';

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { timeStyle: 'short' });

export function TemperaturaInterna() {
  const [texto, setTexto] = useState('');
  const [msg, setMsg] = useState('');
  const [, setVersao] = useState(0);
  const valor = lerNumero(texto);
  const pendentes = temperaturasPendentes();
  const anotar = () => {
    if (valor === undefined) return;
    if (!anotarTemperaturaCamara(valor)) anotarTemperatura(valor);
    setMsg(`Anotado: ${fmt(valor)} °C às ${hora(Date.now())}`);
    setTexto('');
  };
  return (
    <section class="cartao">
      <CampoNumero rotulo="Temperatura interna agora" unidade="°C" valor={texto} onValor={(v: string) => { setTexto(v); setMsg(''); }}
        formato="linha" sequencia={false} ajuda="Entra no relatório da visita" />
      <button type="button" class="botao botao-secundario largura-toda" disabled={valor === undefined} onClick={anotar}>Anotar temperatura</button>
      {msg && <p class="nota dados-msg" role="status">{msg}</p>}
      {pendentes.length > 0 && (
        <p class="nota ajuda">
          Esperando a visita ser salva: {pendentes.map((p) => `${fmt(p[1])} °C (${hora(p[0])})`).join(', ')}.{' '}
          <button type="button" class="botao botao-texto" onClick={() => { usarTemperaturas(); setVersao((n) => n + 1); }}>Apagar anotações</button>
        </p>
      )}
    </section>
  );
}
