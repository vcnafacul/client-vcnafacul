import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Controller, useFormContext } from "react-hook-form";
import { mascaraDoTelefone, type ValoresDosDados } from "./dadosDoColaborador";

/**
 * Nome, nome social e telefone do colaborador, dentro de um `FormProvider`: no
 * aceite do convite, no Meu perfil e no cadastro pelo convite (tickets/073 06).
 */
export function CamposDoColaborador() {
  const {
    control,
    register,
    watch,
    formState: { errors },
  } = useFormContext<ValoresDosDados>();

  return (
    <>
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
    </>
  );
}
