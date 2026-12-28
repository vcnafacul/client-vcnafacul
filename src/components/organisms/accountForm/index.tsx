import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { APELIDO_MAX, apelido } from "@/utils/apelido";
import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import * as yup from "yup";

const schema = yup.object({ nickname: apelido });

interface AccountFormProps {
  apelidoAtual?: string | null;
  /** `true` = salvou: o que está na tela passa a ser o valor de partida. */
  onSubmit: (nickname: string) => Promise<boolean>;
  /** Avisa quando há (ou deixa de haver) mudança sem salvar — o ponto no menu do perfil. */
  onChangesChange?: (temMudancas: boolean) => void;
}

/**
 * Os dados da conta: só o apelido (tickets/073 06). Também com matrícula ativa —
 * o que o cursinho mantém são os dados da matrícula.
 */
export function AccountForm({
  apelidoAtual,
  onSubmit,
  onChangesChange,
}: AccountFormProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { nickname: apelidoAtual ?? "" },
  });

  useEffect(() => {
    onChangesChange?.(isDirty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirty]);

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async ({ nickname }) => {
        if (await onSubmit(nickname)) reset({ nickname });
      })}
      className="flex w-full flex-col gap-4"
    >
      {/* Controller: com o valor no campo, o contador já começa certo */}
      <Controller
        name="nickname"
        control={control}
        render={({ field }) => (
          <Field
            label="Apelido"
            required
            description="É como chamamos você no site. Não precisa ser o seu nome."
            error={errors.nickname?.message}
            maxLength={APELIDO_MAX}
          >
            <Input
              {...field}
              autoComplete="nickname"
              // o que fosse digitado durante o envio se perderia
              readOnly={isSubmitting}
            />
          </Field>
        )}
      />
      <Button
        type="submit"
        loading={isSubmitting}
        disabled={!isDirty}
        className="w-full"
      >
        Salvar
      </Button>
    </form>
  );
}
