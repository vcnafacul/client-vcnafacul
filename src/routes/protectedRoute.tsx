import { DateTime } from "luxon";
import React, { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { encerrarSessaoQueNaoRenovou } from "../services/auth/logout";
import { refreshToken } from "../services/auth/refresh";
import { useAuthStore } from "../store/auth";
import { decoderUser } from "../utils/decodedUser";
import { jwtDecoded } from "../utils/jwt";
import { loginComVolta } from "../utils/caminhoDeVolta";
import { LOGIN_PATH } from "./path";

interface ProtectedRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
}

function ProtectedRoute({ children, redirectTo }: ProtectedRouteProps) {
  const { data, doAuth, logout } = useAuthStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  // Sessão que existia e caiu (venceu e não renovou) × nunca entrou
  const [sessaoCaiu, setSessaoCaiu] = useState(false);
  const { pathname, search } = useLocation();
  // O token sumir depois de existir (o fetchWrapper deslogou) também é sessão que caiu
  const teveSessao = useRef(false);
  if (data.token) teveSessao.current = true;

  useEffect(() => {
    const checkAndRefreshToken = async () => {
      // Sem token, não autenticado
      if (!data.token) {
        if (teveSessao.current) setSessaoCaiu(true);
        setIsAuthenticated(false);
        return;
      }

      try {
        const decoded = jwtDecoded(data.token);
        const isExpired =
          new Date(decoded.exp * 1000) < DateTime.now().toJSDate();

        // Se o token está expirado, tenta renovar
        if (isExpired) {
          setIsRefreshing(true);

          try {
            // ✅ Refresh token vai automaticamente via cookie
            const response = await refreshToken();

            // Atualiza o store com o novo access_token
            // Inteiro, não só o token: as permissões podem ter mudado
            doAuth(decoderUser(response.access_token));

            setIsAuthenticated(true);
          } catch (error) {
            console.error("Erro ao renovar token:", error);
            // Falha ao renovar, faz logout; revogar no servidor não segura a tela
            setSessaoCaiu(true);
            logout();
            setIsAuthenticated(false);
            void encerrarSessaoQueNaoRenovou(error);
          } finally {
            setIsRefreshing(false);
          }
        }
      } catch (error) {
        console.error("Erro ao verificar token:", error);
        setSessaoCaiu(true);
        logout();
        setIsAuthenticated(false);
      }
    };

    checkAndRefreshToken();
  }, [data.token]);

  // Mostra loading durante renovação
  if (isRefreshing) {
    return <div>Renovando sessão...</div>;
  }

  // Sem login: vai para o login e, depois de entrar, volta para este endereço (070-06)
  if (!isAuthenticated) {
    const destino =
      redirectTo ||
      loginComVolta(LOGIN_PATH, pathname + search, sessaoCaiu ? "sessao" : "entrar");
    return <Navigate to={destino} replace />;
  }

  return children;
}

export default ProtectedRoute;
