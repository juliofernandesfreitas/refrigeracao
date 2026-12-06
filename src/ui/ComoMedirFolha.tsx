import { Folha } from './comp/Folha';
import { COMO_MEDIR } from './comoMedir';

interface Props {
  /** Id da leitura aberta (chave de COMO_MEDIR) ou null. */
  leitura: string | null;
  /** Nome da leitura, como aparece no campo. */
  rotulo: string;
  aoFechar: () => void;
}

/** Folha "como tirar esta leitura": o que é, onde medir, instrumento e passo a passo. */
export function ComoMedirFolha({ leitura, rotulo, aoFechar }: Props) {
  const t = leitura ? COMO_MEDIR[leitura] : undefined;
  return (
    <Folha aberta={!!t} titulo={rotulo} aoFechar={aoFechar} rotuloFechar="Entendi">
      {t && (
        <div class="como-medir">
          <p class="como-medir-oque">{t.oQue}</p>
          <dl class="como-medir-fichas">
            <div><dt>Onde medir</dt><dd>{t.onde}</dd></div>
            <div><dt>Instrumento</dt><dd>{t.instrumento}</dd></div>
          </dl>
          <h3>Como tirar</h3>
          <ol class="passos">{t.passos.map((p) => <li>{p}</li>)}</ol>
          {t.cuidados && t.cuidados.length > 0 && (
            <>
              <h3>Cuidados</h3>
              <ul class="como-medir-cuidados">{t.cuidados.map((c) => <li>{c}</li>)}</ul>
            </>
          )}
        </div>
      )}
    </Folha>
  );
}
