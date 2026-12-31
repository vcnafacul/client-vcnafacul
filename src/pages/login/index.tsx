import BaseTemplate from "../../components/templates/baseTemplate";
import "../../styles/graphism.css";

import EntrarComGoogle from "@/components/molecules/entrarComGoogle";
import { Button } from "@/components/ui/button";
import {
  AVISOS_DO_LOGIN,
  avisoDoLogin,
  caminhoDeVolta,
  comVoltar,
} from "@/utils/caminhoDeVolta";
import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "@/lib/toast";
import { ReactComponent as TriangleGreen } from "../../assets/icons/triangle-green.svg";
import { ReactComponent as TriangleYellow } from "../../assets/icons/triangle-yellow.svg";
import LoginForm from "../../components/organisms/loginForm";
import { DASH, REGISTER_PATH } from "../../routes/path";
import { useAuthStore } from "../../store/auth";
import { forgotRegister, loginForm } from "./data";

/** Os `?erro=` com que a api devolve do Google (card 01 de `login-com-google`). */
// eslint-disable-next-line react-refresh/only-export-components
export const ERROS_DO_GOOGLE: Record<string, string> = {
  google: "Não foi possível entrar com o Google. Tente de novo.",
  "conta-removida": "Esta conta foi removida.",
};

function Login() {
  const {
    data: { token },
  } = useAuthStore();
  const navigate = useNavigate();
  const { search } = useLocation();
  const erroDoGoogle = new URLSearchParams(search).get("erro");
  // Quem veio de um fluxo (ex.: a inscrição) volta para ele depois de entrar (065-01)
  const voltar = caminhoDeVolta(search);
  // Veio de uma tela com login (ou a sessão caiu): diz por que está aqui (070-06)
  const aviso = avisoDoLogin(search);

  useEffect(() => {
    if (!aviso || token) return;
    const toastId = `login-${aviso}`;
    // A sessão caiu: o que a tela anterior deixou aberto (um "Salvando…") sai
    if (aviso === "sessao" && !toast.isActive(toastId)) {
      toast.clearWaitingQueue(); // os que passaram do limite ainda não apareceram
      toast.dismiss();
    }
    toast.info(AVISOS_DO_LOGIN[aviso], { toastId });
  }, [aviso, token]);

  useEffect(() => {
    if (erroDoGoogle) {
      toast.error(ERROS_DO_GOOGLE[erroDoGoogle] ?? ERROS_DO_GOOGLE.google, {
        toastId: `google-${erroDoGoogle}`,
      });
    }
  }, [erroDoGoogle]);

  useEffect(() => {
    if (token) {
      navigate(voltar ?? DASH);
    }
  }, [navigate, token, voltar]);

  return (
    <BaseTemplate
      solid={true}
      className="bg-white overflow-y-auto scrollbar-hide h-screen relative"
    >
      <TriangleGreen className="graphism triangle-green" />
      <TriangleYellow className="graphism triangle-yellow" />
      <LoginForm
        {...loginForm}
        onLogin={voltar ? () => navigate(voltar) : undefined}
      />
      <div className="flex mx-auto px-4 justify-between max-w-[500px] w-full">
        {forgotRegister.map(({ label, link }) => (
          // Botão-link do design system; `px-0` alinha o texto às bordas do formulário.
          <Button key={link} asChild variant="link" className="px-0">
            <Link
              // Sem cadastro e vindo de um fluxo: o cadastro é o do próprio fluxo
              // (o da inscrição já vincula a pessoa a ela), não o cadastro comum.
              // Com ?aviso= veio de uma tela com login (070-06): cadastro comum,
              // senão o link volta para a tela, que manda de novo para o login.
              to={
                link === REGISTER_PATH
                  ? aviso ? link : (voltar ?? link)
                  : comVoltar(link, voltar)
              }
            >
              {label}
            </Link>
          </Button>
        ))}
      </div>
      <EntrarComGoogle label="Entrar com Google" voltar={voltar ?? undefined} />
    </BaseTemplate>
  );
}

export default Login;
