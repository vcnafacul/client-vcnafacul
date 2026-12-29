import { FiltroPorColuna } from "@/pages/studentsEnrolled/FiltroPorColuna";
import { Vitrine } from "../tipos";

const nada = () => undefined;

/** O filtro por coluna dos matriculados, conforme a permissão (tickets/084). */
export const vitrineFiltroDosMatriculados: Vitrine = {
  slug: "filtro-dos-matriculados",
  titulo: "Filtro por coluna dos matriculados",
  arquivo: "src/pages/studentsEnrolled/FiltroPorColuna.tsx",
  estados: [
    { slug: "so-visualiza", titulo: "Só visualiza", render: () => <FiltroPorColuna podeVerContato={false} podeVerCpf={false} onChange={nada} /> },
    { slug: "contato", titulo: "Vê e-mail e telefone", render: () => <FiltroPorColuna podeVerContato podeVerCpf={false} onChange={nada} /> },
    { slug: "tudo", titulo: "Vê tudo", render: () => <FiltroPorColuna podeVerContato podeVerCpf onChange={nada} /> },
  ],
};
