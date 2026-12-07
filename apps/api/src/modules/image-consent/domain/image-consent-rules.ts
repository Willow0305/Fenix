/**
 * Autorização de uso de imagem e voz de atletas (DT-119).
 *
 * Fundamentos: Constituição, art. 5º, X e XXVIII, "a"; Código Civil, art. 20; ECA
 * (Lei 8.069/1990), arts. 17 e 18; LGPD (Lei 13.709/2018), arts. 7º, I, 8º, 14 e 18.
 * O texto-modelo abaixo precisa de revisão jurídica antes de valer para dados reais (PEN-082).
 */

/** Usos que a pessoa marca um a um: autorização genérica é nula (LGPD, art. 8º, § 4º). */
export const IMAGE_USES = [
  'allowsSiteAndSocial',
  'allowsLiveStreams',
  'allowsNameWithImage'
] as const;

export type ImageUse = (typeof IMAGE_USES)[number];

export const IMAGE_USE_LABELS: Record<ImageUse, string> = {
  allowsSiteAndSocial: 'Fotos e vídeos no site e nas redes sociais oficiais do clube',
  allowsLiveStreams: 'Transmissões ao vivo e gravações dos jogos no canal do clube no YouTube',
  allowsNameWithImage: 'Identificar o atleta pelo nome ou apelido esportivo junto da imagem'
};

export type ImageUses = Record<ImageUse, boolean>;

/** Tipo do documento do atleta que guarda a cópia assinada. */
export const IMAGE_AUTHORIZATION_DOCUMENT = 'IMAGE_AUTHORIZATION';

export const ADULT_AGE = 18;

/** Motivo gravado quando uma autorização nova substitui a anterior. */
export const SUPERSEDED_REASON = 'Substituída por nova autorização.';

export type Signer = 'ATHLETE' | 'GUARDIAN';

export interface GrantCheck {
  /** Idade na data de hoje; nula sem data de nascimento (tratado como menor). */
  readonly age: number | null;
  readonly signer: Signer;
  readonly uses: ImageUses;
}

export type GrantProblem = 'NO_USE' | 'GUARDIAN_REQUIRED' | 'ADULT_SIGNS';

/**
 * Confere quem pode assinar. Menor de 18 (ou sem data de nascimento) só com pai, mãe ou
 * responsável legal (LGPD, art. 14, § 1º); maior de idade assina por si (Código Civil, art. 5º).
 */
export function grantProblem(input: GrantCheck): GrantProblem | null {
  if (!IMAGE_USES.some((use) => input.uses[use])) {
    return 'NO_USE';
  }

  const minor = input.age === null || input.age < ADULT_AGE;

  if (minor && input.signer !== 'GUARDIAN') {
    return 'GUARDIAN_REQUIRED';
  }

  if (!minor && input.signer === 'GUARDIAN') {
    return 'ADULT_SIGNS';
  }

  return null;
}

/**
 * Texto-modelo publicado como versão 1 quando ainda não há termo. A diretoria pode
 * ajustar em Configurações; cada mudança vira uma nova versão, com hash. A identificação
 * de quem assina, os usos marcados e as assinaturas ficam no formulário impresso.
 */
export const DEFAULT_IMAGE_TERM = `1. O que esta autorização permite
Por este termo, quem assina autoriza o clube, de forma gratuita, a captar, usar e divulgar a imagem (fotos e vídeos) e a voz do atleta identificado neste formulário, registradas em treinos, jogos, campeonatos, seletivas e eventos do clube, somente nos usos marcados no campo "Usos autorizados". Uso não marcado não está autorizado.

2. Para que a imagem será usada
A imagem e a voz serão usadas apenas para divulgar as atividades esportivas e institucionais do clube, nos canais oficiais do clube. Esta autorização não permite vender ou licenciar a imagem, nem usá-la em propaganda de produtos, patrocinadores ou terceiros; esses usos dependem de outra autorização, específica e por escrito.

3. Cuidados com o atleta
O clube não divulgará imagem que exponha o atleta a situação vexatória ou constrangedora, que ofenda sua honra ou dignidade, nem imagens feitas em vestiários ou outros lugares de privacidade. Junto da imagem, o clube não divulgará endereço, telefone, escola, documentos, rotina ou qualquer dado que permita localizar o atleta. Quando o atleta for criança ou adolescente, toda publicação seguirá o seu melhor interesse e o respeito à sua imagem e identidade, como garantem o Estatuto da Criança e do Adolescente (arts. 17 e 18) e a LGPD (art. 14).

4. Transmissões ao vivo e gravações
Quando o uso de transmissões estiver marcado, os jogos poderão ser mostrados ao vivo e a gravação poderá ficar disponível no canal do clube no YouTube e no site do clube. O YouTube é um serviço do Google, com regras próprias e servidores também fora do Brasil (LGPD, art. 33). Em transmissões com crianças ou adolescentes, o clube pode deixar a gravação como "não listada".

5. Sem pagamento e sem obrigação
A autorização é gratuita e não gera pagamento, vínculo de emprego ou qualquer outra obrigação entre as partes. Não autorizar, autorizar só alguns usos ou retirar a autorização depois não impede o atleta de treinar, jogar ou participar de nenhuma atividade do clube.

6. Prazo e como retirar a autorização
A autorização vale a partir da assinatura e por prazo indeterminado, até ser retirada. Ela pode ser retirada a qualquer momento, sem custo e sem precisar explicar o motivo: pelo próprio atleta maior de idade, na área do atleta do site ou falando com a diretoria; pelo responsável legal do atleta menor, falando com a diretoria (LGPD, art. 8º, § 5º). Ao receber o pedido, o clube para de fazer novos usos da imagem e, em até 30 dias, retira ou deixa como "não listados" os conteúdos sob seu controle em que o atleta possa ser identificado, quando isso for pedido. O que foi publicado antes da retirada continua válido, e o clube não controla cópias feitas por outras pessoas fora dos seus canais.

7. Quando o atleta completar 18 anos
A autorização dada pelo responsável continua valendo depois que o atleta completar 18 anos, mas o próprio atleta passa a poder confirmá-la, mudá-la ou retirá-la.

8. Dados pessoais e direitos
A imagem e a voz são dados pessoais, tratados com base no consentimento de quem assina (LGPD, arts. 7º, I, e 8º), conforme a Política de Privacidade publicada no site do clube. A cópia deste termo fica guardada com acesso restrito à diretoria. A qualquer momento, é possível pedir confirmação, acesso, correção, eliminação e informação sobre com quem os dados foram compartilhados (LGPD, art. 18), pelo canal de privacidade indicado na Política de Privacidade.

9. Base legal
Constituição Federal, art. 5º, incisos X e XXVIII, alínea "a"; Código Civil, art. 20; Estatuto da Criança e do Adolescente (Lei 8.069/1990), arts. 17 e 18; Lei Geral de Proteção de Dados Pessoais (Lei 13.709/2018), arts. 7º, 8º, 14, 18 e 33.`;
