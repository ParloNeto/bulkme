import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { diaDe, msAteAmanha, type Dia } from '../dominio/dias';

/** O dia de hoje. Muda sozinho à meia-noite e quando o app volta à tela. */
export function useHoje(): Dia {
  const [hoje, setHoje] = useState(() => diaDe(Date.now()));
  useEffect(() => {
    let virada: ReturnType<typeof setTimeout>;
    const conferir = () => {
      const agora = Date.now();
      setHoje(diaDe(agora));
      clearTimeout(virada);
      virada = setTimeout(conferir, msAteAmanha(agora) + 500);
    };
    conferir();
    // Com o app em segundo plano o temporizador pode não disparar.
    const estado = AppState.addEventListener('change', (s) => s === 'active' && conferir());
    return () => {
      clearTimeout(virada);
      estado.remove();
    };
  }, []);
  return hoje;
}
