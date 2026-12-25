import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { criarConta, entrar } from '../dados/loja';
import { Botao, Campo, Horizonte, LinkTexto, nomeBulkme, Titulo, Txt } from '../ui/base';
import { cor } from '../ui/tema';

const MENSAGENS: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Falta confirmar o e-mail. Abra a mensagem que enviamos e toque no link.',
  user_already_exists: 'Já existe uma conta com este e-mail. Toque em Já tenho conta.',
  weak_password: 'Escolha uma senha mais forte, com pelo menos 8 caracteres.',
  signup_disabled: 'Este app não está aceitando contas novas.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Espere uma hora e tente de novo.',
  email_address_invalid: 'Confira o e-mail digitado.',
  validation_failed: 'Confira o e-mail digitado.',
};

export function explicarErro(e: unknown): string {
  const codigo = (e as { code?: string } | null)?.code;
  if (codigo && MENSAGENS[codigo]) return MENSAGENS[codigo];
  if ((e as { name?: string } | null)?.name === 'AuthRetryableFetchError') return 'Sem conexão com a internet. Tente de novo.';
  return 'Não deu certo. Tente de novo em instantes.';
}

/** `embutido` mostra só o formulário, para entrar de novo pela tela Conta. */
export function Entrar({ embutido, aoEntrar }: { embutido?: boolean; aoEntrar?: () => void }) {
  const [criando, setCriando] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    if (!email.trim() || !senha) return setAviso('Preencha e-mail e senha.');
    if (criando && senha.length < 8) return setAviso(MENSAGENS.weak_password);
    setOcupado(true);
    setAviso('');
    try {
      if (criando) {
        if (await criarConta(email, senha)) {
          setCriando(false);
          setAviso('Conta criada. Confirme pelo link que enviamos ao seu e-mail e depois entre aqui.');
        }
      } else {
        await entrar(email, senha);
        aoEntrar?.();
      }
    } catch (e) {
      setAviso(explicarErro(e));
    } finally {
      setOcupado(false);
    }
  };

  const formulario = (
    <View style={{ gap: 14 }}>
      <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" inputMode="email" />
      <Campo
        rotulo="Senha"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={criando ? 'new-password' : 'current-password'}
        onSubmitEditing={enviar}
      />
      {!!aviso && (
        <Txt accessibilityLiveRegion="polite" c={cor.sol}>
          {aviso}
        </Txt>
      )}
      <Botao texto={ocupado ? 'Aguarde…' : criando ? 'Criar conta' : 'Entrar'} alto desligado={ocupado} onPress={enviar} />
      {!embutido && (
        <LinkTexto
          texto={criando ? 'Já tenho conta' : 'Criar minha conta'}
          onPress={() => {
            setCriando(!criando);
            setAviso('');
          }}
          style={{ alignSelf: 'center' }}
        />
      )}
    </View>
  );
  if (embutido) return formulario;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1, backgroundColor: cor.noite }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 440 }}>
          <Horizonte />
          <View style={{ padding: 24, gap: 18 }}>
            <Image source={nomeBulkme} accessibilityLabel="BulkMe" style={{ width: 162, height: 52, alignSelf: 'center' }} />
            <Titulo tam={28}>{criando ? 'Criar conta' : 'Entrar'}</Titulo>
            {formulario}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
