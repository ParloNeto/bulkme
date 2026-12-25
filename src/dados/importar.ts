import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { lerFicha } from '../dominio/ficha';
import { exerciciosDe, lerLoja, novoId } from './loja';
import { planoDaFicha } from './planos';

/** Abre o seletor de arquivos e cria um plano em rascunho com a ficha. Devolve o id do plano, ou null se a pessoa desistiu. */
export async function importarFicha(): Promise<string | null> {
  // Alguns gerenciadores do Android não reconhecem o tipo do .json; o conteúdo é validado depois.
  const escolha = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (escolha.canceled) return null;
  const arquivo = escolha.assets[0];
  const conteudo = Platform.OS === 'web' ? await arquivo.file!.text() : await new File(arquivo.uri).text();
  const ficha = lerFicha(conteudo, [...exerciciosDe(lerLoja().registros).values()], novoId, 0);
  return planoDaFicha(ficha.treinos, ficha.exercicios);
}
