import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CamposDaCorrecao } from "@/pages/partnerPrepInscritionStudentManager/modal/camposDaCorrecao";
import {
  valoresIniciais,
  ValoresDaCorrecao,
} from "@/pages/partnerPrepInscritionStudentManager/modal/correcaoCadastral";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { useState } from "react";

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
        <CamposDaCorrecao student={estudante} valores={valores} onChange={setValores} erros={{}} />
      </DialogContent>
    </Dialog>
  );
}

