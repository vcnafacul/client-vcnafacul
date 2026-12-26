import { FormDadosDoColaborador } from "@/components/colaborador/FormDadosDoColaborador";
import type { RespostaFalsa, RotaFalsa } from "../fetchFalso";
import { Vitrine } from "../tipos";
import { ConviteComToken } from "./ConviteComToken";

const rotas = (aceite: RespostaFalsa, over = {}): RotaFalsa[] => [
  {
    caminho: /\/convites-colaborador\/por-token\//,
    resposta: {
      corpo: {
        nomeCursinho: "Cursinho Popular Professora Maria Aparecida de São Carlos",
        funcoes: ["Coordenador", "Professor"],
        email: "vitrine@dev.local", // o usuário falso da vitrine
        situacao: "pendente",
        expiraEm: "2027-01-01T00:00:00.000Z",
        temConta: true,
        ...over,
      },
    },
  },
  { metodo: "POST", caminho: /\/convites-colaborador\/aceitar$/, resposta: aceite },
];

/**
 * Aceite do convite com os dados do colaborador (tickets/074 03). Erro nos
 * campos: clicar em "Aceitar convite" com o formulário vazio.
 */
export const vitrineConviteColaborador: Vitrine = {
  slug: "convite-colaborador",
  titulo: "Aceite do convite — dados do colaborador (074/03)",
  arquivo: "src/components/colaborador/FormDadosDoColaborador.tsx",
  estados: [
    {
      slug: "vazio",
      titulo: "Página, vazio (o envio é recusado pela api)",
      rotas: rotas({
        status: 409,
        corpo: {
          message:
            "Você já está vinculado a outro cursinho e não pode aceitar este convite no momento.",
        },
      }),
      render: () => <ConviteComToken />,
    },
    {
      slug: "enviando",
      titulo: "Página, o envio não termina",
      rotas: rotas({ atraso: Infinity }),
      render: () => <ConviteComToken />,
    },
    {
      slug: "representante",
      titulo: "Página do convite de representante (075/03)",
      rotas: rotas({ atraso: Infinity }, { type: "representative" }),
      render: () => <ConviteComToken />,
    },
    {
      slug: "representante-vencido",
      titulo: "Convite de representante vencido (075/03)",
      rotas: rotas({}, { type: "representative", situacao: "expirado" }),
      render: () => <ConviteComToken />,
    },
    {
      slug: "preenchido",
      titulo: "Só o formulário, preenchido com nome social",
      render: () => (
        <div className="mx-auto max-w-xl bg-white p-4">
          <FormDadosDoColaborador
            inicial={{
              firstName: "Maria Eduarda",
              lastName: "de Albuquerque Figueiredo dos Santos",
              useSocialName: true,
              socialName: "Duda",
              phone: "16988880000",
            }}
            textoDoBotao="Salvar dados"
            onSubmit={() => {}}
          />
        </div>
      ),
    },
  ],
};
