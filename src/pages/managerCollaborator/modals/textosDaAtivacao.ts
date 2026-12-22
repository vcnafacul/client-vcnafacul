import { emFrase } from "@/lib/perfis";
import type { ResultadoDaAtivacao } from "@/services/prepCourse/collaborator/change-active";

export function mensagemDaAtivacao(r: ResultadoDaAtivacao): string {
  if (!r.actived) return "Colaborador inativado.";
  // tickets/066 08b: `roles` é tudo o que a pessoa tem depois (pode ter perfil
  // de plataforma junto) — por isso "agora tem", e não "voltou com".
  if (r.funcaoRestaurada && r.roles?.length) {
    const nomes = r.roles.map((p) => `"${p.name}"`);
    return nomes.length === 1
      ? `Colaborador reativado com a função ${nomes[0]}.`
      : `Colaborador reativado. Agora tem ${emFrase(nomes)}.`;
  }
  if (r.funcaoRestaurada && r.role) {
    return `Colaborador reativado com a função "${r.role.name}".`;
  }
  return "Colaborador reativado. Escolha a função em Editar Função.";
}
