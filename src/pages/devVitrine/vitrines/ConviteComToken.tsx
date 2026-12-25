import { BaseTemplateContext } from "@/context/baseTemplateContext";
import ConviteColaborador from "@/pages/conviteColaborador";
import { footer, header } from "@/pages/homeLegacy/data";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

const TEMPLATE = { header, footer, hasFooter: true };

/**
 * A página do convite lê o token da URL e o cabeçalho do contexto da rota: a
 * vitrine põe os dois antes de montar.
 */
export function ConviteComToken() {
  const [params, setParams] = useSearchParams();
  const pronto = params.has("token");

  useEffect(() => {
    if (!pronto) setParams({ token: "vitrine" }, { replace: true });
  }, [pronto, setParams]);

  if (!pronto) return null;
  return (
    <BaseTemplateContext.Provider value={TEMPLATE}>
      <div className="-m-4 bg-white">
        <ConviteColaborador />
      </div>
    </BaseTemplateContext.Provider>
  );
}
