import { NumberFormat } from "@/types/partnerPrepForm/questionForm";
import {
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
} from "@mui/material";
import { FORMATOS_DE_NUMERO } from "../formatoDoNumero";

interface SeletorDeFormatoProps {
  value?: NumberFormat;
  onChange: (format: NumberFormat) => void;
  disabled?: boolean;
}

/** Inteiro, decimal ou moeda, para a pergunta de número (tickets/065-04b). */
export function SeletorDeFormato({ value, onChange, disabled }: SeletorDeFormatoProps) {
  return (
    <FormControl disabled={disabled}>
      <FormLabel id="formato-do-numero">Formato do número</FormLabel>
      <RadioGroup
        aria-labelledby="formato-do-numero"
        value={value ?? NumberFormat.Integer}
        onChange={(e) => onChange(e.target.value as NumberFormat)}
        row
      >
        {FORMATOS_DE_NUMERO.map((formato) => (
          <FormControlLabel
            key={formato.value}
            value={formato.value}
            control={<Radio />}
            label={`${formato.label} (ex.: ${formato.exemplo})`}
          />
        ))}
      </RadioGroup>
      <FormHelperText sx={{ mx: 0 }}>
        A resposta é sempre guardada como número; o formato muda como o estudante digita.
      </FormHelperText>
    </FormControl>
  );
}
