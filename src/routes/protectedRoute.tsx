import { DateTime } from "luxon";
import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { refreshToken } from "../services/auth/refresh";
import { useAuthStore } from "../store/auth";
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

  useEffect(() => {
    const checkAndRefreshToken = async () => {
      // Sem token, não autenticado
      if (!data.token) {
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
            doAuth({
              ...data,
              token: response.access_token,
            });

            setIsAuthenticated(true);
          } catch (error) {
            console.error("Erro ao renovar token:", error);
            // Falha ao renovar, faz logout
            setSessaoCaiu(true);
            logout();
            setIsAuthenticated(false);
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
