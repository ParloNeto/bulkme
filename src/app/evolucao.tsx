import { useDados } from '../dados/loja';
import { Tela, Titulo, Txt } from '../ui/base';
import { ListaExecucoes } from '../ui/ListaExecucoes';
import { cor } from '../ui/tema';

export default function Evolucao() {
  const { sessoes } = useDados();
  return (
    <Tela>
      <Titulo>Evolução</Titulo>
      <Txt c={cor.apoio} style={{ marginBottom: 16 }}>
        {sessoes.length ? 'Seus treinos feitos. Os gráficos por aparelho e por músculo chegam em breve.' : 'Os treinos que você finalizar aparecem aqui.'}
      </Txt>
      <ListaExecucoes sessoes={sessoes} comPlano />
    </Tela>
  );
}
