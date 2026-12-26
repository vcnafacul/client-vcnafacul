import {
  getRepresentativeRoles,
  type RepresentativeRole,
} from "@/services/prepCourse/prepCourse/representative";
import { useAuthStore } from "@/store/auth";
import { useCallback, useEffect, useState } from "react";

/** Os perfis para escolher; sem `prepCourseId`, os de um cursinho novo. */
export function useRepresentativeRoles(prepCourseId?: string) {
  const {
    data: { token },
  } = useAuthStore();
  const [roles, setRoles] = useState<RepresentativeRole[] | null>(null);
  const [erro, setErro] = useState(false);

  const carregar = useCallback(() => {
    setErro(false);
    getRepresentativeRoles(token, prepCourseId)
      .then(setRoles)
      .catch(() => setErro(true));
  }, [token, prepCourseId]);

  useEffect(carregar, [carregar]);

  return { roles, erro, carregar };
}
