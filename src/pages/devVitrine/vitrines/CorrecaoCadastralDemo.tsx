import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SEM_MASCARA } from "@/hooks/useDadosSensiveis";
import { CamposDaCorrecao } from "@/pages/partnerPrepInscritionStudentManager/modal/camposDaCorrecao";
import {
  valoresIniciais,
  ValoresDaCorrecao,
} from "@/pages/partnerPrepInscritionStudentManager/modal/correcaoCadastral";
import { Details } from "@/pages/partnerPrepInscritionStudentManager/modal/details";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { ReactNode, useEffect, useState } from "react";

/** Os campos com a data nova que torna o estudante menor sem responsável. */
export function MenorSemResponsavel({ estudante }: { estudante: XLSXStudentCourseFull }) {
  const [valores, setValores] = useState<ValoresDaCorrecao>(() => {
    const v = valoresIniciais(estudante);
    const d = new Date();
    return { ...v, nascimento: new Date(d.getFullYear() - 16, 3, 12) };
  });
  return (
    <Dialog open>
      <DialogContent size="full" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Corrigir dados cadastrais</DialogTitle>
        </DialogHeader>
        <CamposDaCorrecao
          student={estudante}
          valores={valores}
          onChange={setValores}
          erros={{}}
          mascarar={SEM_MASCARA}
        />
      </DialogContent>
    </Dialog>
  );
}

type Passo =
  | { clicar: string }
  | { aba: string }
  | { digitar: string; em: string };

/**
 * Leva o modal ao estado pedido clicando nele como uma pessoa — só para a
 * vitrine, sem prop de "estado inicial" no componente de verdade.
 */
function Roteiro({ passos, children }: { passos: Passo[]; children: ReactNode }) {
  useEffect(() => {
    let cancelado = false;
    const esperar = () => new Promise((r) => setTimeout(r, 150));
    (async () => {
      for (const p of passos) {
        await esperar();
        if (cancelado) return;
        if ("clicar" in p) {
          const alvo = [...document.querySelectorAll("button")].find(
            (b) => b.getAttribute("aria-label") === p.clicar || b.textContent?.trim() === p.clicar,
          );
          alvo?.click();
        } else if ("aba" in p) {
          const aba = [...document.querySelectorAll('[role="tab"]')].find(
            (t) => t.textContent?.trim() === p.aba,
          ) as HTMLElement | undefined;
          aba?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
          aba?.click();
        } else {
          const rotulo = [...document.querySelectorAll("label")].find((l) =>
            l.textContent?.startsWith(p.em),
          );
          const campo = rotulo?.htmlFor
            ? (document.getElementById(rotulo.htmlFor) as HTMLInputElement | null)
            : null;
          if (campo) {
            const setter = Object.getOwnPropertyDescriptor(
              Object.getPrototypeOf(campo),
              "value",
            )?.set;
            setter?.call(campo, p.digitar);
            campo.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [passos]);
  return <>{children}</>;
}

const nada = () => {};

export function DetalhesNoEstado({
  estudante,
  passos,
}: {
  estudante: XLSXStudentCourseFull;
  passos: Passo[];
}) {
  return (
    <Roteiro passos={passos}>
      <Details
        student={estudante}
        handleClose={nada}
        disableDocuments
        edicao={{ podeEditar: true, onSalvo: nada }}
      />
    </Roteiro>
  );
}
