import RegisterForm from "@/components/organisms/registerForm";
import { useCaminhoAtual } from "@/hooks/useCaminhoAtual";
import { registerForm } from "@/pages/register/data";
import { registerUserFlowStudent } from "@/services/prepCourse/student/registerUserFlowStudent";
import { UserRegister } from "@/types/user/userRegister";
import { ReactComponent as TriangleGreen } from "../../../assets/icons/triangle-green.svg";
import { ReactComponent as TriangleYellow } from "../../../assets/icons/triangle-yellow.svg";
import "../../../styles/graphism.css";

interface Props {
  inscriptionId: string;
  /** Quem já tem cadastro vai para o passo de login (065-01). */
  aoEntrar: () => void;
}

export function PartnerPrepInscriptionStepRegister({
  inscriptionId,
  aoEntrar,
}: Props) {
  // Depois do 2º passo do Google, volta à inscrição já logada
  const voltar = useCaminhoAtual();
  /*
    ⚠️ Com `return`: o formulário espera esta promessa para decidir entre o
    toast de erro e a tela de sucesso. Sem ele, um cadastro recusado pela api
    (email repetido, por exemplo) aparecia como "Cadastro realizado com
    sucesso", e o erro sumia.
  */
  const onRegister = (data: UserRegister) =>
    registerUserFlowStudent(data, inscriptionId as string);
  return (
    <div className="relative min-h-[calc(100vh-theme(spacing.header))] overflow-y-auto scrollbar-hide">
      <TriangleGreen className="graphism triangle-green" />
      <TriangleYellow className="absolute right-0 bottom-0 w-[63px] h-[63px] md:w-[135px] md:h-[135px] rotate-180 z-0 pointer-events-none" />
      <RegisterForm
        title={registerForm.title}
        titleSuccess={registerForm.titleSuccess}
        onRegister={onRegister}
        google={{ voltar }}
        aoEntrar={aoEntrar}
      />
    </div>
  );
}
