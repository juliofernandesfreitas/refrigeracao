import { Cartao } from '../campos';

/** Consulta rápida da válvula de expansão termostática: teste do bulbo, ajuste, bulbo e equalização (ficha F-001). */
export function AjudaVet() {
  return (
    <>
      <Cartao titulo="Teste do bulbo, antes de condenar a válvula">
        <ol class="passos passos-numerados">
          <li>Com o sistema funcionando, solte o bulbo da linha de sucção.</li>
          <li>Mergulhe o bulbo em água com gelo picado (0 °C): a baixa tem que cair e o SA subir (válvula fechando).</li>
          <li>Aqueça o bulbo na mão ou em água morna: a baixa tem que subir rápido (válvula abrindo).</li>
          <li>Se a válvula responde no teste mas falha montada, o problema é posição, contato ou isolamento do bulbo, equalização entupida, orifício sujo ou errado, ou falta de SR na entrada. Não é o elemento termostático.</li>
        </ol>
      </Cartao>
      <Cartao titulo="Ajuste do superaquecimento">
        <ul class="novidade-itens">
          <li>A válvula equilibra três forças: pressão do bulbo = pressão de evaporação + mola.</li>
          <li><strong>Sentido horário:</strong> aperta a mola, fecha a válvula e o SA sobe.</li>
          <li><strong>Sentido anti-horário:</strong> alivia a mola, abre a válvula e o SA desce.</li>
          <li>No máximo 1/4 de volta por vez, e espere uns 15 minutos para estabilizar antes de mexer de novo.</li>
          <li>Depois de trocar o orifício, ajuste de novo.</li>
        </ul>
      </Cartao>
      <Cartao titulo="Bulbo">
        <ul class="novidade-itens">
          <li>Em trecho horizontal e limpo na saída do evaporador, antes de sifão, subida ou trocador de calor.</li>
          <li>Bem preso com abraçadeira metálica e isolado (20 mm ou mais).</li>
          <li>Tubo até 22 mm (7/8"): entre 1 h e 4 h. Tubo maior: às 4 h ou às 8 h.</li>
          <li>Nunca às 6 h, embaixo do tubo, onde junta óleo.</li>
        </ul>
      </Cartao>
      <Cartao titulo="Equalização externa">
        <ul class="novidade-itens">
          <li>Obrigatória quando o evaporador tem distribuidor de líquido ou perda de carga grande; sem ela, o evaporador fica sempre subalimentado.</li>
          <li>Ligue a linha de equalização logo depois do bulbo.</li>
        </ul>
      </Cartao>
      <p class="nota">Fonte: material de dispositivos de expansão enviado pelo Júlio (ficha F-001). Confira sempre com o manual do fabricante da válvula.</p>
    </>
  );
}
