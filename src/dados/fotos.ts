import AsyncStorage from '@react-native-async-storage/async-storage';
import { apagarFoto, baixarFoto, conteudoDaFoto, enderecoDaFoto, guardarFoto } from './cofreFotos';
import { supabase } from './supabase';

/**
 * Fotos dos exercícios. A foto fica no aparelho e uma cópia vai para a nuvem; o exercício guarda só o id.
 * Cada foto nova tem um id novo e nunca é regravada, então não há conflito entre aparelhos.
 */
const balde = () => supabase.storage.from('fotos');
const caminho = (usuario: string, id: string) => `${usuario}/${id}.jpg`;

// ---------- fila ----------
// O que falta fazer na nuvem sobrevive se o app fechar sem internet.

type Fila = Record<string, 'enviar' | 'remover'>;
const chaveDaFila = (usuario: string) => `bulkme:${usuario}:fotos`;
const lerFila = async (usuario: string): Promise<Fila> => JSON.parse((await AsyncStorage.getItem(chaveDaFila(usuario))) ?? '{}');

let vez: Promise<unknown> = Promise.resolve();
function mudarFila(usuario: string, f: (fila: Fila) => void): Promise<void> {
  const feito = vez.then(async () => {
    const fila = await lerFila(usuario);
    f(fila);
    await AsyncStorage.setItem(chaveDaFila(usuario), JSON.stringify(fila));
  });
  vez = feito.catch(() => {});
  return feito;
}

export async function adicionarFoto(usuario: string, id: string, uri: string) {
  await guardarFoto(id, uri);
  await mudarFila(usuario, (fila) => void (fila[id] = 'enviar'));
}

export async function removerFoto(usuario: string, id: string) {
  await mudarFila(usuario, (fila) => void (fila[id] = 'remover'));
  await apagarFoto(id);
}

export async function sincronizarFotos(usuario: string) {
  await vez;
  for (const [id, acao] of Object.entries(await lerFila(usuario))) {
    if (acao === 'remover') {
      const { error } = await balde().remove([caminho(usuario, id)]);
      if (error) throw error;
    } else {
      const conteudo = await conteudoDaFoto(id);
      if (conteudo) {
        const { error } = await balde().upload(caminho(usuario, id), conteudo, { contentType: 'image/jpeg' });
        // Já estava lá: a resposta do envio anterior se perdeu.
        if (error && !/exists|duplicate/i.test(error.message)) throw error;
      }
    }
    await mudarFila(usuario, (fila) => {
      if (fila[id] === acao) delete fila[id];
    });
  }
}

/** Endereço da foto, baixando da nuvem se preciso. Null quando ela ainda não está ao alcance. */
export async function abrirFoto(usuario: string, id: string): Promise<string | null> {
  const local = await enderecoDaFoto(id);
  if (local) return local;
  const { data } = await balde().createSignedUrl(caminho(usuario, id), 60);
  if (!data) return null;
  await baixarFoto(id, data.signedUrl);
  return enderecoDaFoto(id);
}
