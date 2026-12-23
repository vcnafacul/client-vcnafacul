import { useEffect, useState } from "react";
import DocxPreview from "@/components/atoms/docxPreview";
import documentoComImagem from "../fixtures/noticia-com-imagem.docx?url";

/** O .docx de teste dentro do mesmo cartão da página Novidades. */
export function DocumentoComImagem() {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  useEffect(() => {
    fetch(documentoComImagem)
      .then((r) => r.arrayBuffer())
      .then(setBuffer);
  }, []);
  return (
    <div className="bg-page p-3">
      <div className="bg-white rounded-lg shadow-sm border border-border p-4 sm:p-6 md:p-10">
        {buffer ? <DocxPreview arrayBuffer={buffer} /> : <p>Carregando documento...</p>}
      </div>
    </div>
  );
}
