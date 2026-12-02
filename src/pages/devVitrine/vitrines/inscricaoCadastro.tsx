import { PartnerPrepInscriptionStepLogin } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepLogin";
import { PartnerPrepInscriptionStepRegister } from "@/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepRegister";
import { Vitrine } from "../tipos";

/** Entrada da inscrição sem login: cadastro com "Já tem cadastro? Entrar" (tickets/065, card 01). */
export const vitrineInscricaoCadastro: Vitrine = {
  slug: "inscricao-cadastro",
  titulo: "Inscrição: cadastro e login",
  arquivo: "src/pages/partnerPrepInscription/steps/partnerPrepInscriptionStepRegister.tsx",
  estados: [
    {
      slug: "cadastro",
      titulo: "Cadastro (primeira tela de quem não está logado)",
      render: () => (
        <PartnerPrepInscriptionStepRegister inscriptionId="insc-1" aoEntrar={() => {}} />
      ),
    },
    {
      slug: "login",
      titulo: "Login (depois de \"Já tem cadastro? Entrar\")",
      render: () => <PartnerPrepInscriptionStepLogin setStepCurrently={() => {}} />,
    },
  ],
};
