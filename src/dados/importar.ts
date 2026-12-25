import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { lerFicha } from '../dominio/ficha';
import { exerciciosDe, lerLoja, novoId, salvarFicha, treinosDe } from './loja';

/** Abre o seletor de arquivos e grava a ficha. Devolve quantos treinos entraram, ou null se a pessoa desistiu. */
export async function importarFicha(): Promise<number | null> {
  // Alguns gerenciadores do Android não reconhecem o tipo do .json; o conteúdo é validado depois.
  const escolha = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (escolha.canceled) return null;
  const arquivo = escolha.assets[0];
  const conteudo = Platform.OS === 'web' ? await arquivo.file!.text() : await new File(arquivo.uri).text();
  const { registros } = lerLoja();
  const treinos = treinosDe(registros);
  const ordem = treinos.length ? Math.max(...treinos.map((t) => t.ordem)) + 1 : 0;
  const ficha = lerFicha(conteudo, [...exerciciosDe(registros).values()], novoId, ordem);
  salvarFicha(ficha.treinos, ficha.exercicios);
  return ficha.treinos.length;
}
