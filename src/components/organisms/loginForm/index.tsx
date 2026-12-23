/* eslint-disable @typescript-eslint/no-explicit-any */
import { useNavigate } from "react-router-dom";
import { useToastAsync } from "../../../hooks/useToastAsync";
import { DASH } from "../../../routes/path";
import Login from "../../../services/auth/login";
import { useAuthStore } from "../../../store/auth";
import type { FormFieldInput } from "@/components/formulario/tipos";
import FormSubmit from "../formSubmit";

export interface LoginFormProps {
  title: string;
  subtitle: string;
  labelSubmit: string;
  formData: FormFieldInput[];
  onLogin?: (data: any) => void;
}

function LoginForm({
  title,
  subtitle,
  labelSubmit,
  formData,
  onLogin,
}: LoginFormProps) {
  const { doAuth } = useAuthStore();
  const navigate = useNavigate();
  const executeAsync = useToastAsync();

  const login = async (data: any) => {
    await executeAsync({
      action: () => Login(data.email.toLowerCase(), data.password),
      loadingMessage: "Entrando...",
      successMessage: "Login realizado com sucesso!",
      errorMessage: (e) => `Erro ao tentar fazer login - ${e.message}`,
      onSuccess: (res) => {
        doAuth(res);
        if (onLogin) onLogin(res);
        else navigate(DASH);
      },
    });
  };

  return (
    <div className="w-full flex justify-start items-center flex-col mx-auto">
      {/*
        Mesma largura do "Entrar com Google" e dos links abaixo (max-w-[500px]
        com px-4): sem `w-full`, a coluna encolhia até o conteúdo e os campos
        ficavam mais estreitos que o resto.
      */}
      <div className="mt-20 flex w-full max-w-[500px] flex-col items-center px-4">
        <h1 className="text-h1 text-foreground mb-6 text-center">{title}</h1>
        <p className="text-body text-foreground text-center my-5">
          {subtitle}
        </p>
        <FormSubmit
          className="w-full my-4 flex flex-col gap-4"
          formFields={formData}
          labelSubmit={labelSubmit}
          onSubmit={login}
        />
      </div>
    </div>
  );
}

export default LoginForm;
