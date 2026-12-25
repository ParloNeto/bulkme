import { CATALOGO } from './catalogo';
import { normalizar } from './ficha';
import type { Exercicio } from './tipos';

/** Exercício do catálogo e a ilustração que mostra o mesmo movimento. Sem uma fiel, o exercício fica de fora. */
const DO_CATALOGO = {
  'supino-inclinado-com-halteres': 'incline-dumbbell-press',
  'supino-inclinado-com-barra': 'incline-bench-press',
  'crossover-de-baixo-para-cima': 'incline-cable-fly',
  'supino-reto-com-barra': 'bench-press',
  'supino-reto-na-maquina': 'machine-chest-press',
  'voador-peck-deck': 'pec-deck',
  'crucifixo-com-halteres': 'dumbbell-fly',
  'crossover': 'cable-fly',
  'supino-reto-no-banco': 'bench-press',
  'supino-declinado': 'decline-bench-press',
  'paralelas-no-graviton': 'chest-dip',
  'puxada-frontal': 'lat-pulldown',
  'puxada-com-triangulo': 'close-grip-lat-pulldown',
  'pulldown-com-barra-reta': 'straight-arm-pulldown',
  'barra-fixa-no-graviton': 'assisted-pull-up',
  'puxada-aberta-com-barra-reta': 'wide-grip-lat-pulldown',
  'remada-baixa': 'seated-row',
  'remada-na-maquina': 'machine-row',
  'remada-curvada': 'barbell-row',
  'remada-unilateral': 'one-arm-dumbbell-row',
  'remada-curvada-guiada': 'barbell-row',
  'remada-na-maquina-pegada-neutra': 'chest-supported-row',
  'extensao-lombar': 'back-extension',
  'levantamento-terra': 'deadlift',
  'desenvolvimento-na-maquina': 'machine-shoulder-press',
  'desenvolvimento-com-halteres': 'standing-dumbbell-press',
  'desenvolvimento-com-halteres-sentado': 'seated-dumbbell-press',
  'elevacao-frontal-alternada': 'cable-front-raise',
  'elevacao-lateral': 'lateral-raise',
  'elevacao-lateral-na-polia': 'cable-lateral-raise',
  'elevacao-lateral-na-maquina': 'machine-lateral-raise',
  'remada-alta-na-polia-baixa-com-barra-reta': 'upright-row',
  'voador-inverso': 'reverse-pec-deck',
  'face-pull': 'face-pull',
  'rosca-direta': 'ez-bar-curl',
  'rosca-scott-na-maquina': 'preacher-curl',
  'rosca-martelo': 'hammer-curl',
  'rosca-direta-com-halteres': 'bicep-curl',
  'triceps-corda': 'rope-tricep-pushdown',
  'triceps-barra-na-polia': 'tricep-pushdown',
  'triceps-frances': 'dumbbell-overhead-tricep-extension',
  'triceps-frances-na-polia-com-corda': 'overhead-tricep-extension',
  'leg-press-45': 'leg-press',
  'cadeira-extensora': 'leg-extension',
  'agachamento-livre': 'squat',
  'agachamento-no-hack': 'hack-squat',
  'mesa-flexora': 'lying-leg-curl',
  'cadeira-flexora': 'seated-leg-curl',
  'stiff': 'romanian-deadlift',
  'elevacao-pelvica': 'hip-thrust',
  'gluteo-na-maquina': 'machine-glute-kickback',
  'gluteo-na-polia': 'cable-kickback',
  'elevacao-de-quadril-na-maquina': 'smith-machine-hip-thrust',
  'cadeira-abdutora': 'hip-abduction-machine',
  'cadeira-adutora': 'hip-adduction-machine',
  'panturrilha-em-pe': 'standing-calf-raise',
  'panturrilha-sentado': 'seated-calf-raise',
  'abdominal-na-maquina': 'crunch',
  'abdominal-na-polia': 'cable-crunch',
  'supino-inclinado-na-maquina': 'machine-chest-press',
  'supino-inclinado-articulado-cimerian': 'machine-chest-press',
  'crossover-na-maquina': 'cable-fly',
  'puxada-pegada-neutra-nautilus': 'close-grip-lat-pulldown',
  'remada-baixa-com-triangulo': 'seated-row',
  'rosca-alternada': 'bicep-curl',
  'triceps-na-maquina': 'assisted-dip',
  'leg-press-45-pes-afastados': 'leg-press',
  'leg-press-horizontal': 'leg-press',
} as const;

export type Ilustracao = (typeof DO_CATALOGO)[keyof typeof DO_CATALOGO];

const porId = new Map<string, Ilustracao>(Object.entries(DO_CATALOGO));
const palavras = (nome: string) => normalizar(nome).split(/[^a-z0-9]+/).filter(Boolean);
const nomes = CATALOGO.filter((e) => porId.has(e.id))
  .map((e) => ({ id: e.id, palavras: palavras(e.nome) }))
  .sort((a, b) => b.palavras.length - a.palavras.length);

/**
 * Ilustração automática. Nos exercícios criados pela pessoa, vale a do catálogo cujo nome inteiro
 * aparece no nome dela: "Rosca martelo no banco" usa a de "Rosca martelo".
 */
export function ilustracaoDe(e: Pick<Exercicio, 'id' | 'nome'>): Ilustracao | null {
  const direta = porId.get(e.id);
  if (direta) return direta;
  if (CATALOGO.some((x) => x.id === e.id)) return null;
  const tem = new Set(palavras(e.nome));
  const achado = nomes.find((n) => n.palavras.every((p) => tem.has(p)));
  return achado ? (porId.get(achado.id) ?? null) : null;
}
