import { EmptyState } from "@/components/ui/data-state";
import { ConteudoNaoEncontrado } from "@/pages/paginaNaoEncontrada";
import { Vitrine } from "../tipos";

/**
 * A 404 e o EmptyState com `titleAs`: a página usa o h1 (maior); a lista segue
 * com o `p` de sempre, para conferir que nada mudou nela.
 */
export const vitrinePaginaNaoEncontrada: Vitrine = {
  slug: "pagina-nao-encontrada",
  titulo: "Página não encontrada (404)",
  arquivo: "src/pages/paginaNaoEncontrada/index.tsx",
  estados: [
    {
      slug: "deslogado",
      titulo: "Sem login: só 'Ir para a página inicial'",
      render: () => (
        <div className="bg-white">
          <ConteudoNaoEncontrado logado={false} />
        </div>
      ),
    },
    {
      slug: "logado",
      titulo: "Com login: página inicial e painel",
      render: () => (
        <div className="bg-white">
          <ConteudoNaoEncontrado logado />
        </div>
      ),
    },
    {
      slug: "cursinho-inativo",
      titulo: "Página do cursinho que não existe ou não está ativa",
      render: () => (
        <div className="bg-white">
          <ConteudoNaoEncontrado
            logado={false}
            dica="Este endereço não existe ou a página do cursinho não está ativa."
          />
        </div>
      ),
    },
    {
      slug: "estado-vazio-de-lista",
      titulo: "EmptyState numa lista (titleAs padrão, deve ficar como antes)",
      render: () => (
        <div className="bg-white">
          <EmptyState title="Nenhuma prova cadastrada" hint="As provas que você criar aparecem aqui." />
        </div>
      ),
    },
  ],
};
