# BulkMe

App de gestão de treinos de musculação para Android e navegador: organiza os treinos em planos com objetivo e período, mostra a semana em um calendário, registra carga e repetições de cada série, guarda os ajustes de cada aparelho e sincroniza tudo entre o celular e o computador. Funciona sem internet e envia o que faltou quando a conexão volta.

## Rodar

```
npm install
npm run web      # no navegador
npm test         # regras de carga, treino e sincronização
npm run tipos
```

## Instalador para Android

Cada envio ao GitHub roda os testes e gera o `bulkme.apk` (fluxo **Android**, na aba Actions, em Artifacts). Ele usa a chave de assinatura padrão do modelo do Expo, que é pública: serve para instalar direto no celular, mas a Play Store exige uma chave própria.

## Versão de computador

Cada envio também publica o app em https://parloneto.github.io/bulkme (fluxo **Web**). Precisa estar ligado em Settings, Pages, Source: GitHub Actions.

## Como está organizado

- `src/dominio`: regras sem tela nem rede (cargas, séries, descanso, leitura da ficha)
- `src/dados`: armazenamento no aparelho, conta e sincronização
- `src/ui`, `src/telas`, `src/app`: componentes e telas
- `supabase/migrations`: estrutura do banco

A carga fica guardada como foi digitada. O exercício diz se ela vale para cada lado e se há barra, e o app calcula o total.

O **plano** ativo é o último ativado, então ativar um novo nunca altera o anterior. Cada treino é uma divisão (A, B, C…) e aponta para o seu plano; os de antes dos planos ficam no plano `inicial`. A sessão copia o nome do plano, a divisão e o dia em que começou. Períodos e calendário usam dias sem hora (`src/dominio/dias.ts`), para não depender de fuso.

As **ilustrações** vêm dentro do app e funcionam sem internet. São adaptadas de Workout Guide e Everkinetic, sob CC BY-SA 4.0 (veja `assets/exercicios/CREDITOS.md`). A foto que a pessoa envia tem prioridade: é reduzida no aparelho e guardada na pasta fechada `fotos` do Supabase.

Cada plano, treino, sessão e exercício é um registro com a hora da última mudança; quando dois aparelhos mexem no mesmo, vale o mais recente. O banco só deixa cada conta ler e gravar os próprios registros. A chave em `.env` é a pública do Supabase, feita para ir dentro do app.
