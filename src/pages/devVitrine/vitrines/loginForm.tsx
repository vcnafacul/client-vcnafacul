import EntrarComGoogle from "@/components/molecules/entrarComGoogle";
import LoginForm from "@/components/organisms/loginForm";
import { Button } from "@/components/ui/button";
import { forgotRegister, loginForm } from "@/pages/login/data";
import { Link } from "react-router-dom";
import { Vitrine } from "../tipos";

/**
 * O formulário de login nos contextos em que aparece: os campos e o Entrar têm
 * de ficar na largura dos links e do "Entrar com Google". O passo de login da
 * inscrição está na vitrine `inscricao-cadastro/login`.
 */
export const vitrineLoginForm: Vitrine = {
  slug: "login-form",
  titulo: "Formulário de login",
  arquivo: "src/components/organisms/loginForm/index.tsx",
  estados: [
    {
      slug: "pagina-de-login",
      titulo: "Como na página de login (com links e Google)",
      render: () => (
        <div className="bg-white">
          <LoginForm {...loginForm} onLogin={() => {}} />
          <div className="mx-auto flex w-full max-w-[500px] justify-between px-4">
            {forgotRegister.map(({ label, link }) => (
              <Button key={link} asChild variant="link" className="px-0">
                <Link to={link}>{label}</Link>
              </Button>
            ))}
          </div>
          <EntrarComGoogle label="Entrar com Google" />
        </div>
      ),
    },
    {
      slug: "no-convite",
      titulo: "Dentro do convite de colaborador (contêiner max-w-xl com px-4)",
      render: () => (
        <div className="mx-auto flex max-w-xl flex-col items-center gap-4 bg-white px-4 py-16 text-center">
          <p className="text-body text-muted-foreground">
            Entre com a conta do email convidado para aceitar.
          </p>
          <LoginForm {...loginForm} onLogin={() => {}} />
          <EntrarComGoogle label="Entrar com Google" />
        </div>
      ),
    },
  ],
};
