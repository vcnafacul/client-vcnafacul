import { Alert } from "@/components/ui/alert";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FormLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Mascaras } from "@/hooks/useDadosSensiveis";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import {
  precisaCriarResponsavel,
  temResponsavel,
  ValoresDaCorrecao,
} from "./correcaoCadastral";

interface Props {
  student: XLSXStudentCourseFull;
  valores: ValoresDaCorrecao;
  onChange: (valores: ValoresDaCorrecao) => void;
  erros: Partial<Record<string, string>>;
  /** O "ocultar dados sensíveis" da tela: o CPF atual da dica segue ele. */
  mascarar: Mascaras;
}

/**
 * Os 8 campos que o cursinho corrige (tickets/068 05). O CPF chega mascarado
 * para quem não tem Gerenciar Processo Seletivo: o campo começa vazio e só é
 * enviado se for preenchido.
 */
export function CamposDaCorrecao({
  student,
  valores,
  onChange,
  erros,
  mascarar,
}: Props) {
  const muda = (parcial: Partial<ValoresDaCorrecao>) =>
    onChange({ ...valores, ...parcial });
  const mudaResponsavel = (
    parcial: Partial<ValoresDaCorrecao["responsavel"]>,
  ) =>
    onChange({
      ...valores,
      responsavel: { ...valores.responsavel, ...parcial },
    });
  const criarResponsavel = precisaCriarResponsavel(student, valores);
  const cpfAtual =
    !valores.cpf && student.cpf ? `Atual: ${mascarar.cpf(student.cpf)}. ` : "";

  return (
    <div className="flex flex-col gap-4">
      <FormLegend />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nome" required error={erros.nome}>
          <Input
            value={valores.nome}
            onChange={(e) => muda({ nome: e.target.value })}
          />
        </Field>
        <Field label="Sobrenome" required error={erros.sobrenome}>
          <Input
            value={valores.sobrenome}
            onChange={(e) => muda({ sobrenome: e.target.value })}
          />
        </Field>
        <Field label="Data de nascimento" required error={erros.nascimento}>
          <DatePicker
            value={valores.nascimento}
            onChange={(d) => muda({ nascimento: d })}
            captionLayout="dropdown"
            startMonth={new Date(1900, 0)}
            endMonth={new Date()}
            max={new Date()}
          />
        </Field>
        <Field
          label="CPF"
          error={erros.cpf}
          hint={`${cpfAtual}Preencha só para corrigir.`}
        >
          <Input
            inputMode="numeric"
            value={valores.cpf}
            onChange={(e) => muda({ cpf: e.target.value })}
          />
        </Field>
        <Field label="Nome social" error={erros.nomeSocial}>
          <Input
            value={valores.nomeSocial}
            onChange={(e) => muda({ nomeSocial: e.target.value })}
          />
        </Field>
        <div className="flex items-end">
          <Switch
            label="Usar nome social"
            checked={valores.usarNomeSocial}
            onCheckedChange={(v) => muda({ usarNomeSocial: v })}
          />
        </div>
      </div>

      {temResponsavel(student) && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-h3 text-foreground">
            Responsável legal
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Nome do responsável"
              required
              error={erros["responsavel.nome"]}
            >
              <Input
                value={valores.responsavel.nome}
                onChange={(e) => mudaResponsavel({ nome: e.target.value })}
              />
            </Field>
            <Field
              label="CPF do responsável"
              error={erros["responsavel.cpf"]}
              hint={`Atual: ${mascarar.cpf(student.cpf_guardiao_legal) || "—"}. Preencha só para corrigir.`}
            >
              <Input
                inputMode="numeric"
                value={valores.responsavel.cpf}
                onChange={(e) => mudaResponsavel({ cpf: e.target.value })}
              />
            </Field>
          </div>
        </fieldset>
      )}

      {criarResponsavel && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-h3 text-foreground">
            Responsável legal
          </legend>
          <Alert
            variant="info"
            title="Com a nova data, o estudante é menor de idade"
          >
            Informe o responsável legal: nome, CPF, telefone e parentesco.
          </Alert>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Nome do responsável"
              required
              error={erros["responsavel.nome"]}
            >
              <Input
                value={valores.responsavel.nome}
                onChange={(e) => mudaResponsavel({ nome: e.target.value })}
              />
            </Field>
            <Field
              label="CPF do responsável"
              required
              error={erros["responsavel.cpf"]}
            >
              <Input
                inputMode="numeric"
                value={valores.responsavel.cpf}
                onChange={(e) => mudaResponsavel({ cpf: e.target.value })}
              />
            </Field>
            <Field
              label="Telefone do responsável"
              required
              error={erros["responsavel.telefone"]}
            >
              <Input
                type="tel"
                value={valores.responsavel.telefone}
                onChange={(e) => mudaResponsavel({ telefone: e.target.value })}
              />
            </Field>
            <Field
              label="Parentesco"
              required
              error={erros["responsavel.parentesco"]}
            >
              <Input
                value={valores.responsavel.parentesco}
                onChange={(e) =>
                  mudaResponsavel({ parentesco: e.target.value })
                }
              />
            </Field>
          </div>
        </fieldset>
      )}
    </div>
  );
}
