import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FormLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  mascaraDoTelefone,
  paraEnvio,
  schemaDosDados,
  type DadosDoColaborador,
} from "./dadosDoColaborador";

interface Props {
  /** Sem ele, o formulário começa vazio. */
  inicial?: Omit<DadosDoColaborador, "socialName"> & {
    socialName?: string | null;
  };
  textoDoBotao: string;
  /** `true` = salvou: o que está na tela passa a ser o valor de partida. */
  onSubmit: (dados: DadosDoColaborador) => Promise<boolean | void> | void;
  /** Edição: avisa se há mudança sem salvar, e sem mudança não se salva. */
  onChangesChange?: (temMudancas: boolean) => void;
  /** Entre os campos e o botão — por exemplo, a recusa da api. */
  children?: ReactNode;
}

/**
 * Nome, nome social e telefone do colaborador (tickets/074 03) — no aceite do
 * convite e, no card 07, no Meu perfil. O que foi digitado fica na tela se o
 * envio falhar.
 */
export function FormDadosDoColaborador({
  inicial,
  textoDoBotao,
  onSubmit,
  onChangesChange,
  children,
}: Props) {
  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: yupResolver(schemaDosDados),
    defaultValues: {
      firstName: inicial?.firstName ?? "",
      lastName: inicial?.lastName ?? "",
      useSocialName: inicial?.useSocialName ?? false,
      socialName: inicial?.socialName ?? "",
      phone: mascaraDoTelefone(inicial?.phone ?? ""),
    },
  });

  // Só durante o envio, não na validação: campo desabilitado não recebe o foco do erro.
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    onChangesChange?.(isDirty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirty]);

  return (
    <form
      // a validação é a do schema, com o erro no campo
      noValidate
      onSubmit={handleSubmit(async (valores) => {
        setEnviando(true);
        try {
          if ((await onSubmit(paraEnvio(valores, !!inicial))) === true)
            reset(valores);
        } finally {
          setEnviando(false);
        }
      })}
      className="flex w-full flex-col gap-4 text-left"
    >
      {/* display: contents mantém o espaçamento; o que fosse digitado durante o envio se perderia */}
      <fieldset disabled={enviando} className="contents">
        <FormLegend />
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <Field label="Nome" required error={errors.firstName?.message}>
            <Input autoComplete="given-name" {...register("firstName")} />
          </Field>
          <Field label="Sobrenome" required error={errors.lastName?.message}>
            <Input autoComplete="family-name" {...register("lastName")} />
          </Field>
        </div>
        <Controller
          name="useSocialName"
          control={control}
          render={({ field: { value, onChange, ref, onBlur } }) => (
            <Checkbox
              ref={ref}
              label="Usar nome social"
              checked={value}
              onBlur={onBlur}
              onCheckedChange={(marcado) => onChange(marcado === true)}
            />
          )}
        />
        {watch("useSocialName") && (
          <Field label="Nome social" required error={errors.socialName?.message}>
            <Input {...register("socialName")} />
          </Field>
        )}
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <Field
              label="Telefone"
              required
              hint="Com DDD."
              error={errors.phone?.message}
            >
              <Input
                {...field}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                onChange={(e) => field.onChange(mascaraDoTelefone(e.target.value))}
              />
            </Field>
          )}
        />
      </fieldset>
      {children}
      <Button
        type="submit"
        loading={isSubmitting}
        disabled={!!onChangesChange && !isDirty}
        className="w-full"
      >
        {textoDoBotao}
      </Button>
    </form>
  );
}
