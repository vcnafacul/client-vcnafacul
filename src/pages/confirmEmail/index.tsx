import { CreateFlow } from "@/enums/users/createFlow";
import { useToastAsync } from "@/hooks/useToastAsync";
import {
  DASH,
  LOGIN_PATH,
  PARTNER_PREP,
  PARTNER_PREP_INSCRIPTION,
} from "@/routes/path";
import { confirmEmail } from "@/services/auth/confirmEmail";
import { comVoltar } from "@/utils/caminhoDeVolta";
import { jwtDecoded } from "@/utils/jwt";
import queryString from "query-string";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuthStore } from "../../store/auth";

export function ConfirmEmailPage() {
  const location = useLocation();
  const getToken = (queryString.parse(location.search).token as string) || "";

  const { doAuth } = useAuthStore();
  const navigate = useNavigate();

  const executeAsync = useToastAsync();

  /** A inscrição de quem se cadastrou por ela — vem no token do link. */
  const inscricaoDoToken = (): string | null => {
    try {
      const { user } = jwtDecoded(getToken);
      return user.flow === CreateFlow.CREATE_STUDENT
        ? `/${PARTNER_PREP}${PARTNER_PREP_INSCRIPTION}/${user.inscriptionId}`
        : null;
    } catch {
      return null;
    }
  };

  const handleConfirmEmail = async () => {
    await executeAsync({
      action: () => confirmEmail(getToken),
      loadingMessage: "Confirmando email...",
      successMessage: "Email confirmado com sucesso",
      errorMessage: "Erro ao confirmar email",
      onSuccess: (res) => {
        toast.success("Obrigado por confirmar seu email");
        doAuth(res);
        navigate(inscricaoDoToken() ?? DASH, { relative: "route" });
      },
      onError: (error) => {
        // Link clicado de novo: entra e volta para a inscrição (065-01)
        if (error.message === "Email já validado")
          navigate(comVoltar(LOGIN_PATH, inscricaoDoToken()));
      },
    });
  };

  useEffect(() => {
    handleConfirmEmail();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getToken]);

  return <></>;
}
