import { Directory, File, Paths } from 'expo-file-system';

// No celular as fotos são arquivos do app. Na web, veja cofreFotos.web.ts.
const pasta = () => new Directory(Paths.document, 'fotos');
const arquivo = (id: string) => new File(pasta(), `${id}.jpg`);
const abrirPasta = () => pasta().create({ intermediates: true, idempotent: true });

export async function guardarFoto(id: string, uri: string): Promise<void> {
  await abrirPasta();
  await new File(uri).copy(arquivo(id), { overwrite: true });
}

export async function baixarFoto(id: string, url: string): Promise<void> {
  await abrirPasta();
  await File.downloadFileAsync(url, arquivo(id), { idempotent: true });
}

/** Endereço para mostrar na tela, ou null se a foto não está neste aparelho. */
export async function enderecoDaFoto(id: string): Promise<string | null> {
  const f = arquivo(id);
  return f.exists ? f.uri : null;
}

export async function conteudoDaFoto(id: string): Promise<ArrayBuffer | Blob | null> {
  const f = arquivo(id);
  return f.exists ? f.arrayBuffer() : null;
}

export async function apagarFoto(id: string): Promise<void> {
  const f = arquivo(id);
  if (f.exists) await f.delete();
}
