import {
  POLITICA_DE_PRIVACIDADE_URL,
  TERMOS_DE_USO_URL,
} from "@/config/documentosLegais";
import { CamposDoColaborador } from "@/components/colaborador/CamposDoColaborador";
import {
  paraEnvio,
  schemaDosDados,
  type ValoresDosDados,
} from "@/components/colaborador/dadosDoColaborador";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FormLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToastAsync } from "@/hooks/useToastAsync";
import { toast } from "@/lib/toast";
import { APELIDO_MAX, apelido } from "@/utils/apelido";
import { yupResolver } from "@hookform/resolvers/yup";
import { XCircle } from "lucide-react";
import type { ReactNode } from "react";
import {
  Controller,
  FormProvider,
  useForm,
  type Resolver,
} from "react-hook-form";
import * as yup from "yup";
import { StepProps } from "..";
import { UserRegister } from "../../../../types/user/userRegister";

const schemaDaConta = yup.object({
  nickname: apelido,
  isAtLeast14: yup
    .boolean()
    .default(false)
    .oneOf([true], "Você precisa ter 14 anos ou mais para se cadastrar."),
  lgpd: yup
    .boolean()
    .default(false)
    .oneOf([true], "Você deve aceitar os termos e políticas."),
});

type Valores = yup.InferType<typeof schemaDaConta> & ValoresDosDados;

interface Step2Props extends StepProps {
  dataUser: UserRegister;
  next: () => void;
  /** Sem `back`, não há passo anterior — o cadastro pelo Google. */
  back?: () => void;
  /** Só cadastra: o aviso de sucesso e o de erro são deste passo (tickets/092). */
  onRegister: (data: UserRegister) => Promise<void>;
  mensagemDeSucesso?: string;
  /**
   * Cadastro pelo convite: pede também nome e telefone, que são do colaborador
   * — a conta só guarda o apelido (tickets/073).
   */
  pedeDadosDoColaborador?: boolean;
  /**
   * Nome e sobrenome que o Google já deu, para os dados do colaborador. ⚠️ Não
   * sugerem o apelido: quem escolhe é a pessoa.
   */
  valoresIniciais?: { firstName?: string; lastName?: string };
}

function Step2({
  dataUser,
  next,
  back,
  onRegister,
  pedeDadosDoColaborador = false,
  valoresIniciais,
  mensagemDeSucesso = "Cadastro realizado com sucesso",
}: Step2Props) {
  const executeAsync = useToastAsync();

  const form = useForm<Valores>({
    resolver: yupResolver(
      pedeDadosDoColaborador
        ? schemaDaConta.concat(schemaDosDados)
        : schemaDaConta,
    ) as unknown as Resolver<Valores>,
    defaultValues: {
      nickname: "",
      isAtLeast14: false,
      lgpd: false,
      firstName: valoresIniciais?.firstName ?? "",
      lastName: valoresIniciais?.lastName ?? "",
      useSocialName: false,
      socialName: "",
      phone: "",
    },
  });
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = form;

  const enviar = async (valores: Valores) => {
    const { nickname, isAtLeast14, lgpd } = valores;
    // O erro da tentativa anterior fica na tela: sai antes de uma nova.
    toast.dismiss();
    await executeAsync({
      action: () =>
        onRegister({
          ...dataUser,
          nickname,
          isAtLeast14,
          lgpd,
          ...(pedeDadosDoColaborador && paraEnvio(valores)),
        }),
      loadingMessage: "Cadastrando ... ",
      successMessage: mensagemDeSucesso,
      errorMessage: (error: Error) => error.message,
      errorStaysOpen: true,
      onSuccess: () => next(),
    });
  };

  const caixa = (nome: "isAtLeast14" | "lgpd", texto: ReactNode) => (
    <Controller
      name={nome}
      control={control}
      render={({ field: { value, onChange, onBlur, ref } }) => (
        <div>
          <Checkbox
            ref={ref}
            label={<span>{texto}</span>}
            checked={value}
            onBlur={onBlur}
            onCheckedChange={(marcado) => onChange(marcado === true)}
            aria-required
            aria-invalid={!!errors[nome]}
            aria-describedby={errors[nome] ? `erro-${nome}` : undefined}
          />
          {errors[nome] && (
            <p
              id={`erro-${nome}`}
              className="flex items-center gap-1.5 text-caption text-muted-foreground"
            >
              <XCircle
                aria-hidden="true"
                className="size-3.5 shrink-0 text-destructive"
              />
              {errors[nome]?.message}
            </p>
          )}
        </div>
      )}
    />
  );

  const link = (texto: string, href: string) => (
    <a
      className="font-extrabold text-muted-foreground underline"
      // sem isto, o clique também marcaria a caixa
      onClick={(e) => e.stopPropagation()}
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      {texto}
    </a>
  );

  return (
    <FormProvider {...form}>
      <form
        onSubmit={handleSubmit(enviar)}
        noValidate
        className="w-full flex flex-col gap-4"
      >
        <FormLegend />
        <Field
          label="Apelido"
          required
          description="É como vamos chamar você no site. Não precisa ser o seu nome."
          error={errors.nickname?.message}
          maxLength={APELIDO_MAX}
        >
          <Input autoComplete="nickname" {...register("nickname")} />
        </Field>
        {pedeDadosDoColaborador && (
          <>
            <p className="text-body text-muted-foreground">
              Estes dados são para o cursinho: o nome aparece para a equipe, e o
              telefone, só para a gestão.
            </p>
            <CamposDoColaborador />
          </>
        )}
        <div className="flex flex-col gap-2">
          {caixa("isAtLeast14", "Tenho 14 anos ou mais")}
          {caixa(
            "lgpd",
            <>
              Eu li e aceito os{" "}
              {link("termos de uso", TERMOS_DE_USO_URL)} e as{" "}
              {link(
                "políticas de privacidade",
                POLITICA_DE_PRIVACIDADE_URL,
              )}
            </>,
          )}
        </div>
        <div className="flex gap-4">
          {back && (
            <Button
              className="w-full"
              variant="primary"
              size="lg"
              type="button"
              onClick={back}
            >
              Voltar
            </Button>
          )}
          <Button
            className="w-full"
            variant="cta"
            size="lg"
            type="submit"
            loading={isSubmitting}
          >
            Cadastrar
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

export default Step2;
