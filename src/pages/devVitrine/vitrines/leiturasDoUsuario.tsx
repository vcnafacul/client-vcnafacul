import { ChatHeader } from "@/components/chat/ChatHeader";
import { SupportInboxView } from "@/components/support/SupportInboxView";
import { InitiateConversationDialog } from "@/pages/admin/support/InitiateConversationDialog";
import { BuscaDePessoas } from "@/pages/dashPush/components/BuscaDePessoas";
import ModalSendEmail from "@/pages/dashRoles/modals/ModalSendEmail";
import ModalDoUsuario from "@/pages/dashRoles/modals/ModalDoUsuario";
import type { ConversationDoc } from "@/services/firebase/conversations";
import { Vitrine } from "../tipos";

/** Apelido e e-mail da conta nas telas de quem administra ou atende (tickets/073, 07b). */
const conversa = (id: string, over: Partial<ConversationDoc>) =>
  ({
    id,
    userId: id,
    userName: "Mari",
    userEmail: "mari@exemplo.com",
    status: "open",
    originLabel: "Declaração de interesse",
    cursinhoName: "Cursinho Popular Pré-Vestibular",
    unreadCountStudent: 0,
    unreadCountSupport: 0,
    lastMessageText: "Oi, não consigo enviar o meu documento.",
    lastMessageAt: { toMillis: () => Date.now() - 3_600_000 },
    ...over,
  }) as ConversationDoc;

const EMAIL_LONGO = "maria.eduarda.dos.santos.oliveira.2027@provedor-com-nome-longo.com.br";
const conversas = [
  conversa("1", { unreadCountSupport: 2 }),
  conversa("2", { userName: "Maria Eduarda dos Santos Olive", userEmail: EMAIL_LONGO }),
  conversa("3", { userName: "João Pereira (antiga)", userEmail: undefined }),
];
const nada = () => {};

export const vitrineLeiturasDoUsuario: Vitrine = {
  slug: "leituras-do-usuario",
  titulo: "Usuário: apelido e e-mail da conta",
  arquivo: "src/components/support/SupportInboxView.tsx",
  estados: [
    {
      slug: "conversas",
      titulo: "Lista de conversas do suporte",
      render: () => (
        <SupportInboxView
          title="Suporte"
          convs={conversas}
          sorted={conversas}
          selected={null}
          selectedId={null}
          onSelect={nada}
          onClose={nada}
          search=""
          onSearchChange={nada}
          userId="u1"
          activeTab="active"
          onTabChange={nada}
          archivedCount={0}
          showCursinho
        />
      ),
    },
    {
      slug: "topo-da-conversa",
      titulo: "Topo da conversa",
      render: () => (
        <div className="space-y-4">
          {conversas.map((c) => (
            <ChatHeader
              key={c.id}
              conversationId={c.id}
              title={c.userName}
              email={c.userEmail}
              subtitle={c.originLabel ?? undefined}
              cursinhoLine={c.cursinhoName ?? undefined}
              showAvatar
              status="open"
              onBack={nada}
              onClose={nada}
            />
          ))}
        </div>
      ),
    },
    {
      slug: "iniciar-conversa",
      titulo: "Iniciar conversa",
      rotas: [
        {
          caminho: /search-users-by-name/,
          resposta: { corpo: [{ id: "u1", name: "Mari", email: EMAIL_LONGO }] },
        },
      ],
      render: () => <InitiateConversationDialog open onOpenChange={nada} onCreated={nada} />,
    },
    {
      slug: "enviar-email",
      titulo: "Enviar Email",
      rotas: [
        {
          caminho: /search-users-by-name/,
          resposta: { corpo: [{ id: "u1", name: "Mari", email: EMAIL_LONGO }] },
        },
      ],
      render: () => <ModalSendEmail isOpen handleClose={nada} />,
    },
    {
      slug: "push-pessoas",
      titulo: "Push: pessoas escolhidas",
      render: () => (
        <BuscaDePessoas
          escolhidas={[
            { id: "u1", name: "Mari", email: "mari@exemplo.com", devices: 2 },
            { id: "u2", name: "Mari", email: EMAIL_LONGO, devices: 0 },
          ]}
          onChange={nada}
        />
      ),
    },
    {
      slug: "modal-do-usuario",
      titulo: "Modal da tela de usuários",
      rotas: [
        {
          caminho: /\/resumo$/,
          resposta: {
            corpo: {
              conta: {
                id: "u1",
                apelido: "Mari",
                email: EMAIL_LONGO,
                cadastradoEm: "2026-01-10T12:00:00Z",
                ultimoAcesso: null,
                emailConfirmado: true,
                desativada: false,
                funcoes: [],
              },
              colaborador: null,
              estudante: { atual: [], historico: [] },
            },
          },
        },
      ],
      render: () => (
        <ModalDoUsuario isOpen userId="u1" funcao="Aluno (sem perfil)" openUpdateRole={nada} handleClose={nada} />
      ),
    },
  ],
};
