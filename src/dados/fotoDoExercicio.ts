import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import type { Exercicio } from '../dominio/tipos';
import { abrirFoto, adicionarFoto, removerFoto } from './fotos';
import { lerLoja, novoId, salvarExercicio, sincronizarAgora, useLoja } from './loja';

const LADO_MAXIMO = 800;

/** Reduz a foto a menos de 200 KB. Regravar também apaga a localização que a câmera guarda no arquivo. */
async function reduzir(uri: string, largura: number, altura: number): Promise<string> {
  const contexto = ImageManipulator.manipulate(uri);
  if (Math.max(largura, altura) > LADO_MAXIMO) contexto.resize(largura >= altura ? { width: LADO_MAXIMO } : { height: LADO_MAXIMO });
  const imagem = await contexto.renderAsync();
  return (await imagem.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 })).uri;
}

/** Abre a galeria e troca a foto do exercício. Devolve false se a pessoa desistiu. */
export async function escolherFoto(exercicioId: string, atual: () => Exercicio | undefined): Promise<boolean> {
  const escolha = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  const usuario = lerLoja().usuario?.id;
  if (escolha.canceled || !usuario) return false;
  const { uri, width, height } = escolha.assets[0];
  const fotoId = novoId();
  await adicionarFoto(usuario, fotoId, await reduzir(uri, width, height));
  // Lê o exercício de novo: ele pode ter mudado enquanto a galeria estava aberta.
  const e = atual();
  if (!e || e.id !== exercicioId) return false;
  salvarExercicio({ ...e, fotoId });
  if (e.fotoId) await removerFoto(usuario, e.fotoId);
  return true;
}

export async function tirarFotoDoExercicio(e: Exercicio) {
  const usuario = lerLoja().usuario?.id;
  if (!usuario || !e.fotoId) return;
  const { fotoId, ...resto } = e;
  salvarExercicio(resto);
  await removerFoto(usuario, fotoId);
  void sincronizarAgora();
}

/** Endereço da foto para mostrar. Tenta de novo a cada sincronização, até ela chegar. */
export function useFoto(fotoId: string | undefined): string | null {
  const usuario = useLoja((e) => e.usuario?.id);
  const nuvem = useLoja((e) => e.nuvem);
  const [foto, setFoto] = useState<{ id: string; uri: string } | null>(null);
  const pronta = foto && foto.id === fotoId ? foto.uri : null;
  useEffect(() => {
    if (!fotoId || !usuario || pronta) return;
    let vale = true;
    abrirFoto(usuario, fotoId)
      .then((uri) => vale && uri && setFoto({ id: fotoId, uri }))
      .catch(() => {});
    return () => void (vale = false);
  }, [fotoId, usuario, nuvem, pronta]);
  return pronta;
}
