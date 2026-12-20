import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import { FORMATOS_DE_NUMERO } from "../formatoDoNumero";

interface SeletorDeFormatoProps {
  value?: NumberFormat;
  onChange: (format: NumberFormat) => void;
  disabled?: boolean;
}

/** Inteiro, decimal ou moeda, para a pergunta de número (tickets/065-04b). */
export function SeletorDeFormato({ value, onChange, disabled }: SeletorDeFormatoProps) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-label">Formato do número</legend>
      <RadioGroup
        value={value ?? NumberFormat.Integer}
        onValueChange={(v) => onChange(v as NumberFormat)}
        className="sm:grid-flow-col sm:justify-start sm:gap-6"
      >
        {FORMATOS_DE_NUMERO.map((formato) => (
          <RadioGroupItem
            key={formato.value}
            value={formato.value}
            label={`${formato.label} (ex.: ${formato.exemplo})`}
            disabled={disabled}
          />
        ))}
      </RadioGroup>
      <p className="text-caption text-muted-foreground">
        A resposta é sempre guardada como número; o formato muda como o estudante digita.
      </p>
    </fieldset>
  );
}
