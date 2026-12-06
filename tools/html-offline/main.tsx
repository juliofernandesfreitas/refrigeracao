/** HTML offline: só o Laboratório do simulador, num arquivo único (ver montar.mjs). */
import '../../src/estilo/tokens.css';
import '../../src/estilo/base.css';
import '../../src/estilo/componentes.css';
import '../../src/estilo/simulador.css';
import './pagina.css';
import { render } from 'preact';
import { SimuladorLaboratorio } from '../../src/ui/simulador/SimulatorScreen';
import type { Config } from '../../src/ui/config';

render(<SimuladorLaboratorio cfg={{ unidade: 'psig' } as Config} />, document.getElementById('lab')!);
