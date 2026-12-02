import EntrarComGoogle from "@/components/molecules/entrarComGoogle";
import { Button } from "@/components/ui/button";
import LoginForm from "@/components/organisms/loginForm";
import { useCaminhoAtual } from "@/hooks/useCaminhoAtual";
import { loginForm } from "@/pages/login/data";
import { FORGOT_PASSWORD_PATH } from "@/routes/path";
import { comVoltar } from "@/utils/caminhoDeVolta";
import { Link } from "react-router-dom";
import { ReactComponent as TriangleGreen } from "../../../assets/icons/triangle-green.svg";
import { ReactComponent as TriangleYellow } from "../../../assets/icons/triangle-yellow.svg";
import "../../../styles/graphism.css";

interface Props {
  setStepCurrently: () => void;
}

export function PartnerPrepInscriptionStepLogin({ setStepCurrently }: Props) {
  // ⚠️ A inscrição se remonta pelo login (o login por senha recarrega a página)
  const voltar = useCaminhoAtual();
  return (
    <div>
      <TriangleGreen className="graphism triangle-green" />
      <TriangleYellow className="graphism triangle-yellow" />
      <LoginForm {...loginForm} onLogin={() => window.location.reload()} />
      <div className="flex mx-auto px-4 justify-between max-w-[500px] w-full">
        {/* Botões-link do design system; `px-0` alinha o texto às bordas do formulário. */}
        <Button asChild variant="link" className="px-0">
          <Link to={comVoltar(FORGOT_PASSWORD_PATH, voltar)}>
            Esqueci minha senha
          </Link>
        </Button>
        <Button
          type="button"
          variant="link"
          className="px-0"
          onClick={setStepCurrently}
        >
          Não possuo cadastro
        </Button>
      </div>
      <EntrarComGoogle label="Entrar com Google" voltar={voltar} />
    </div>
  );
}
