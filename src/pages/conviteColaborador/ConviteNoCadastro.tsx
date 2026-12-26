import type { ConvitePorToken } from "@/services/prepCourse/conviteColaborador";
import { convidaRepresentante } from "./textos";

/** O convite acima do formulário de cadastro, por email e pelo Google. */
export function ConviteNoCadastro({
  convite,
  aoConcluir,
  className = "",
}: {
  convite: ConvitePorToken;
  /** "Ao concluir o cadastro" */
  aoConcluir: string;
  className?: string;
}) {
  const representante = convidaRepresentante(convite);
  return (
    <p data-convite className={`text-center ${className}`}>
      {representante ? (
        <>
          Você foi convidado para representar o{" "}
          <strong>{convite.nomeCursinho}</strong>, com acesso de{" "}
          <strong>{convite.funcao}</strong>.
        </>
      ) : (
        <>
          Você foi convidado para o <strong>{convite.nomeCursinho}</strong> como{" "}
          <strong>{convite.funcao}</strong>.
        </>
      )}{" "}
      {aoConcluir}, você já entra como{" "}
      {representante ? "representante" : "colaborador"}.
    </p>
  );
}
