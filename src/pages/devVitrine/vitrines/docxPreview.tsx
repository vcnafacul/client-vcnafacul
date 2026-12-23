import { Vitrine } from "../tipos";
import { DocumentoComImagem } from "./DocxPreviewDemo";

/**
 * Documento .docx com uma imagem de 16 cm (tickets/070): no celular a imagem tem de
 * caber na largura do documento, sem cortar à direita. Mesmo cartão da página Novidades.
 * O arquivo de teste (fixtures/noticia-com-imagem.docx) foi montado à mão: texto e uma
 * imagem inline de 16 × 9 cm.
 */
export const vitrineDocxPreview: Vitrine = {
  slug: "docx-preview",
  titulo: "Documento .docx (Novidades, estudos, conteúdos)",
  arquivo: "src/components/atoms/docxPreview/index.tsx",
  estados: [
    {
      slug: "imagem-larga",
      titulo: "Texto e uma imagem de 16 cm",
      render: () => <DocumentoComImagem />,
    },
  ],
};
