// O localStorage tem só 5 MB para tudo, então as fotos ficam no Cache do navegador.
const abrir = () => caches.open('bulkme-fotos');
const chave = (id: string) => `/fotos/${id}.jpg`;
/** Um endereço por foto, para não deixar cópias presas na memória. */
const enderecos = new Map<string, string>();

async function gravar(id: string, url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Foto não baixou (${r.status})`);
  await (await abrir()).put(chave(id), new Response(await r.blob(), { headers: { 'Content-Type': 'image/jpeg' } }));
}

export const guardarFoto = gravar;
export const baixarFoto = gravar;

export async function conteudoDaFoto(id: string): Promise<ArrayBuffer | Blob | null> {
  const r = await (await abrir()).match(chave(id));
  return r ? r.blob() : null;
}

export async function enderecoDaFoto(id: string): Promise<string | null> {
  const pronto = enderecos.get(id);
  if (pronto) return pronto;
  const conteudo = (await conteudoDaFoto(id)) as Blob | null;
  if (!conteudo) return null;
  const novo = enderecos.get(id) ?? URL.createObjectURL(conteudo);
  enderecos.set(id, novo);
  return novo;
}

export async function apagarFoto(id: string): Promise<void> {
  await (await abrir()).delete(chave(id));
  const endereco = enderecos.get(id);
  if (endereco) URL.revokeObjectURL(endereco);
  enderecos.delete(id);
}
