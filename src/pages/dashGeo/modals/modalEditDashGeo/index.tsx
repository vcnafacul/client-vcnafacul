/* eslint-disable @typescript-eslint/no-explicit-any */
import { Geolocation } from "@/types/geolocation/geolocation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import MapBox from "@/components/molecules/mapBox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ModalMotivoRejeicao } from "../modalMotivoRejeicao";
import { MotivoRejeicaoGeo } from "../modalMotivoRejeicao/motivos";
import { ModalProps } from "@/types/modal";
import { StatusEnum } from "@/enums/generic/statusEnum";
import { useToastAsync } from "@/hooks/useToastAsync";
import {
  UpdateGeolocation,
  UpdateGeolocationStatus,
} from "@/services/geolocation/updateGeolocation";
import { useAuthStore } from "@/store/auth";
import { BtnProps } from "@/types/generic/btnProps";
import { ValidationGeolocation } from "@/types/geolocation/validationGeolocation";
import { TypeMarker } from "@/types/map/marker";
import { cn } from "@/lib/utils";
import { getStatusIcon } from "@/utils/getStatusIcon";
import leaflet, { LatLngTuple } from "leaflet";
import { Control, useController, useForm } from "react-hook-form";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { toast } from "@/lib/toast";
import { prepCourseInfo } from "../../data";
import { PrepCourseInfo } from "./Fields/prepCourseInfo";

import { Checkbox } from "@/components/ui/checkbox";
import { stateOptions } from "@/pages/register/data";
import { fetchAddressByCep } from "@/services/geolocation/fetchAddressByCep";
import { useCepDoMapa } from "@/hooks/useCepDoMapa";
import {
  AddressResponse,
  getCepByLatAndLon,
} from "@/services/geolocation/getCepByLatAndLon";
import { yupResolver } from "@hookform/resolvers/yup";
import { socialLinksSchema } from "@/utils/socialLinks";
import { renderToStaticMarkup } from "react-dom/server";
import * as yup from "yup";
import { ReactComponent as PointIcon } from "../../../../assets/images/home/univ_public.svg";

interface ModalEditDashGeoProps extends ModalProps {
  rawGeo: Geolocation;
  updateStatus: (cardId: string) => void;
  updateGeo: (geo: Geolocation) => void;
  isOpen: boolean;
}

type NomeDaRevisao = "reportAddress" | "reportContact" | "reportOther";

/** Checkbox do Radix ligado ao form pelo `useController`: valor, onChange e ref (foco) seguem o form. */
function CaixaDeRevisao({
  control,
  name,
  label,
  disabled,
}: {
  control: Control<any>;
  name: NomeDaRevisao;
  label: string;
  disabled: boolean;
}) {
  const { field } = useController({ control, name });
  return (
    <Checkbox
      ref={field.ref}
      name={field.name}
      label={label}
      checked={!!field.value}
      onCheckedChange={(marcado) => field.onChange(marcado === true)}
      onBlur={field.onBlur}
      disabled={disabled}
    />
  );
}

function ModalEditDashGeo({
  rawGeo,
  handleClose,
  updateStatus,
  updateGeo,
}: ModalEditDashGeoProps) {
  const [editing, setEditing] = useState<boolean>(false);
  const [selectedPosition, setSelectedPosition] = useState<number[]>([
    rawGeo.latitude,
    rawGeo.longitude,
  ]);
  const [refuse, setRefuse] = useState<boolean>(false);
  const [modified, setModified] = useState<boolean>(false);
  const [comeBack, setComeback] = useState<boolean>(false);
  const [useCep, setUseCep] = useState<boolean>(false);
  const [geo, setGeo] = useState<Geolocation>(rawGeo);

  const schema = yup.object().shape({
    id: yup.string().default(geo.id),
    latitude: yup
      .number()
      .default(geo.latitude)
      .required("Latitude é obrigatória"),
    longitude: yup
      .number()
      .default(geo.longitude)
      .required("Longitude é obrigatória"),
    name: yup.string().default(geo.name).required("Nome é obrigatório"),
    category: yup
      .string()
      .default(geo.category)
      .when("type", {
        is: (value: TypeMarker) => value == TypeMarker.geo,
        then: () => yup.string().required("Categoria é obrigatória"),
        otherwise: () => yup.string().notRequired(),
      }),
    cep: yup.string().default(geo.cep).required("CEP é obrigatório"),
    street: yup
      .string()
      .default(geo.street)
      .required("Logradouro é obrigatório"),
    number: yup.string().default(geo.number).required("Número é obrigatório"),
    complement: yup.string().default(geo.complement).nullable(),
    neighborhood: yup
      .string()
      .default(geo.neighborhood)
      .required("Bairro é obrigatório"),
    city: yup.string().default(geo.city).required("Cidade é obrigatória"),
    state: yup.string().default(geo.state).required("Estado é obrigatório"),
    phone: yup.string().default(geo.phone).nullable(),
    whatsapp: yup.string().default(geo.whatsapp).nullable(),
    email: yup
      .string()
      .default(geo.email)
      .when("type", {
        is: (value: TypeMarker) => value !== TypeMarker.univPublic,
        then: () =>
          yup.string().email("Email inválido").required("Email é obrigatório"),
        otherwise: () => yup.string().email("Email inválido").nullable(),
      }),
    site: socialLinksSchema.site.default(geo.site),
    instagram: socialLinksSchema.instagram.default(geo.instagram),
    facebook: socialLinksSchema.facebook.default(geo.facebook),
    youtube: socialLinksSchema.youtube.default(geo.youtube),
    linkedin: socialLinksSchema.linkedin.default(geo.linkedin),
    twitter: socialLinksSchema.twitter.default(geo.twitter),
    tiktok: socialLinksSchema.tiktok.default(geo.tiktok),
    reportAddress: yup.bool().default(geo.reportAddress),
    reportContact: yup.bool().default(geo.reportContact),
    reportOther: yup.bool().default(geo.reportOther),
    campus: yup
      .string()
      .default(geo.campus)
      .when("type", {
        is: (value: TypeMarker) => value == TypeMarker.univPublic,
        then: () => yup.string().required("Campus é obrigatória"),
        otherwise: () => yup.string().notRequired(),
      }),
    type: yup.number().default(geo.type),
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });
  const cep = watch("cep");

  // Abrir a edição recarrega o CEP salvo: isso não é "digitar" e não move o pin
  // (antes ia para o centro do CEP e salvar qualquer campo gravava o ponto errado).
  const { marcarCepConhecido, novaConsultaDoMapa } = useCepDoMapa(
    cep,
    rawGeo.cep,
    (digitado, ehAtual) => {
      fetchAddressByCep(digitado)
        .then((data) => ehAtual() && setAddressFromCep(data, digitado))
        .catch((err) => {
          toast.error(err.message || "Erro ao buscar endereço pelo CEP.");
        });
    },
  );

  const {
    data: { token },
  } = useAuthStore();

  const executeAsync = useToastAsync();

  const UpdateGeo = async (body: any) => {
    body["id"] = geo.id;
    if (selectedPosition[0] !== 0) {
      body["latitude"] = selectedPosition[0];
      body["longitude"] = selectedPosition[1];
    }

    await executeAsync({
      action: () => UpdateGeolocation({ body, token }),
      loadingMessage: "Atualizando Cursinho...",
      successMessage: `Cursinho ${body.name} atualizado com sucesso`,
      errorMessage: (error) => error.message,
      onSuccess: () => updateGeo(body),
    });
  };

  const UpdateStatus = async (body: ValidationGeolocation) => {
    const status = body.status === 1 ? "Aprovado" : "Rejeitado";

    await executeAsync({
      action: () => UpdateGeolocationStatus({ body, token }),
      loadingMessage: "Atualizando Cursinho...",
      successMessage: `Cursinho ${geo.name} atualizado com sucesso: Status - ${status}`,
      errorMessage: (error) => error.message,
      onSuccess: () => {
        updateStatus(geo.id);
        handleClose!();
      },
    });
  };

  const update = async (
    status: StatusEnum,
    motivo?: MotivoRejeicaoGeo,
    complemento?: string,
  ) => {
    const body: ValidationGeolocation = {
      geoId: geo.id,
      status: status,
      motivo,
      refuseReason: complemento,
    };
    await UpdateStatus(body);
  };

  const btns: BtnProps[] = [
    {
      children: "Aceitar",
      type: "button",
      onClick: () => {
        // Aprovar publica no mapa público do Localiza: confirma antes.
        if (!confirm(`Aprovar "${geo.name}"? Ele passa a aparecer no mapa.`)) return;
        update(StatusEnum.Approved);
      },
      status: StatusEnum.Approved,
      variant: "cta",
      editing: false,
    },
    {
      children: "Rejeitar",
      type: "button",
      onClick: () => {
        setRefuse(true);
      },
      status: StatusEnum.Rejected,
      variant: "destructive",
      editing: false,
    },
    {
      children: "Editar",
      type: "button",
      onClick: () => {
        setEditing(true);
      },
      editing: false,
    },
    {
      children: "Fechar",
      type: "button",
      onClick: handleClose,
      editing: false,
    },
    { children: "Salvar", type: "submit", variant: "cta", editing: true },
    {
      children: "Voltar",
      type: "button",
      onClick: () => {
        if (modified) setComeback(true);
        else setEditing(false);
      },
      editing: true,
    },
  ];

  const revisoes: { name: NomeDaRevisao; title: string }[] = [
    { name: "reportAddress", title: "Endereço" },
    { name: "reportContact", title: "Redes Sociais e Contatos" },
    { name: "reportOther", title: "Outros" },
  ];

  const setAddressFromMap = (data: AddressResponse) => {
    const cep = data.address.postcode.replace("-", "") || "";
    const city = data.address.city || data.address.town || "";
    const street = data.address.road || "";
    const neighborhood = data.address.suburb || "";
    const state = stateOptions.find((opt) =>
      opt.label.includes(data.address.state)
    )?.value as string;

    setValue("cep", cep);
    setValue("city", city);
    setValue("street", street);
    setValue("neighborhood", neighborhood);
    setValue("state", state);

    setGeo({
      ...geo,
      cep,
      city,
      street,
      neighborhood,
      state,
    });
  };

  const MapEvents = () => {
    useMapEvents({
      click: (e) => {
        const { lat, lng } = e.latlng;
        setSelectedPosition([lat, lng]);
        // Mesmo com a localização manual, o clique descarta a busca de CEP pendente.
        const ehAtual = novaConsultaDoMapa();

        if (!useCep) {
          getCepByLatAndLon(lat, lng)
            .then((res) => {
              if (!ehAtual()) return;
              marcarCepConhecido(res.address.postcode?.replace("-", "") || "");
              setAddressFromMap(res);
            })
            .catch((error) => {
              toast.error(
                `Não foi possível buscar as informações do ponto selecionado. ${error.message}`
              );
            });
        }
      },
    });

    return null; // Não renderiza nada, apenas anexa eventos
  };

  const CenterMap = ({ position }: { position: LatLngTuple }) => {
    const map = useMap();
    useEffect(() => {
      if (position[0] !== 0 && position[1] !== 0) {
        map.setView(position, map.getZoom()); // Atualiza a visualização do mapa para o novo ponto
      }
    }, [position, map]);

    return null;
  };

  const Event = () => {
    if (!editing) return null;
    return (
      <>
        <MapEvents />
        <Marker
          position={selectedPosition as LatLngTuple}
          alt="novo"
          icon={leaflet.divIcon({
            className: "w-8 h-8",
            html: renderToStaticMarkup(
              <div className="relative">
                <PointIcon className="fill-info absolute  h-8" />
              </div>
            ),
            iconAnchor: [16, 32], // <-- Aqui está o ajuste
          })}
        ></Marker>
        <CenterMap position={selectedPosition as LatLngTuple} />
      </>
    );
  };

  const ModalRefused = () => {
    return !refuse ? null : (
      <ModalMotivoRejeicao
        isOpen={refuse}
        handleClose={() => setRefuse(false)}
        onConfirm={(motivo, complemento) => {
          setRefuse(false);
          update(StatusEnum.Rejected, motivo, complemento);
        }}
      />
    );
  };

  const setAddressFromCep = (data: any, cep: string) => {
    const street = data.street || "";
    const neighborhood = data.neighborhood || "";
    const city = data.city || "";
    const state = data.state || "";
    setValue("street", street);
    setValue("neighborhood", neighborhood);
    setValue("city", city);
    setValue("state", state);
    let newGeo = {
      ...geo,
      cep: cep,
      street: street,
      neighborhood: neighborhood,
      city: city,
      state: state,
    };
    if (
      !useCep &&
      data.location?.coordinates?.latitude &&
      data.location?.coordinates?.longitude
    ) {
      const latitude = parseFloat(data.location.coordinates.latitude);
      const longitude = parseFloat(data.location.coordinates.longitude);
      setSelectedPosition([latitude, longitude]);
      newGeo = {
        ...newGeo,
        latitude,
        longitude,
      };
    }
    setGeo(newGeo);
  };

  const ModalComeBack = () => {
    return (
      <AlertDialog
        open={comeBack && modified}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setComeback(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar alterações</AlertDialogTitle>
            <AlertDialogDescription>
              Suas alterações ainda não foram salvas. Se você sair agora, perderá todas as alterações. Deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                reset();
                // o CEP salvo volta sem a pessoa digitar: não mover o pin
                marcarCepConhecido(rawGeo.cep);
                setComeback(false);
                setModified(false);
                setEditing(false);
                setSelectedPosition([rawGeo.latitude, rawGeo.longitude]);
                setGeo(rawGeo);
              }}
            >
              Descartar alterações
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  };

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
    const subscription = watch(() => {
      setModified(true);
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  useEffect(() => {
    register("longitude");
    register("latitude");
    register("name");
    register("category");
    register("cep");
    register("street");
    register("number");
    register("complement");
    register("neighborhood");
    register("city");
    register("state");
    register("phone");
    register("whatsapp");
    register("email");
    register("site");
    register("instagram");
    register("facebook");
    register("youtube");
    register("linkedin");
    register("twitter");
    register("campus");
  }, [register]);

  useEffect(() => {
    if (geo) {
      setValue("id", geo.id);
      setValue("longitude", geo.longitude);
      setValue("latitude", geo.latitude);
      setValue("name", geo.name);
      setValue("category", geo.category);
      setValue("cep", geo.cep);
      setValue("street", geo.street);
      setValue("number", geo.number);
      setValue("complement", geo.complement);
      setValue("neighborhood", geo.neighborhood);
      setValue("city", geo.city);
      setValue("state", geo.state);
      setValue("phone", geo.phone);
      setValue("whatsapp", geo.whatsapp);
      setValue("email", geo.email);
      setValue("site", geo.site);
      setValue("instagram", geo.instagram);
      setValue("facebook", geo.facebook);
      setValue("youtube", geo.youtube);
      setValue("linkedin", geo.linkedin);
      setValue("twitter", geo.twitter);
      setValue("tiktok", geo.tiktok);
      setValue("reportAddress", geo.reportAddress);
      setValue("reportContact", geo.reportContact);
      setValue("reportOther", geo.reportOther);
      setValue("campus", geo.campus);
    }
  }, [geo, setValue]);


  return (
    <div>
      <form
        className="flex flex-col md:flex-row gap-4 "
        onSubmit={handleSubmit(UpdateGeo)}
      >
        <div className="w-full">
          <input {...register("id")} className="hidden" />
          <h2 className="text-h1 text-foreground mb-6 text-center flex w-full justify-center gap-4 items-center">
            Informação do Cursinho {getStatusIcon(geo.status)}
          </h2>
          <PrepCourseInfo
            form={prepCourseInfo}
            setValue={setValue}
            errors={errors}
            edit={editing}
            geo={{
              ...geo,
              latitude: selectedPosition[0],
              longitude: selectedPosition[1],
            }}
          />
          <div className="bg-destructive"></div>
        </div>
        {/* 30vw só lado a lado (md+): empilhado, dava ~112px no celular. */}
        <div className="w-full md:max-w-[30vw]">
          <h2 className="text-h1 text-foreground mb-6 text-center">Endereço do Cursinho</h2>
          <MapBox
            className="h-80 border border-border z-0"
            zoom={16}
            center={[selectedPosition[0], selectedPosition[1]]}
            markers={[
              {
                id: rawGeo.id,
                lat: rawGeo.latitude,
                lon: rawGeo.longitude,
                type: rawGeo.type,
              },
            ]}
            mapEvent={Event()}
          />
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex items-center justify-start gap-4">
              <Checkbox
                label="Definir localização manualmente"
                checked={useCep}
                onCheckedChange={(marcado) => setUseCep(marcado === true)}
                disabled={!editing}
              />
            </div>
            <div className="flex flex-col">
              <span>lat: {selectedPosition[0]}</span>
              <span>lon: {selectedPosition[1]}</span>
            </div>
          </div>

          <h3 id="revisoes-necessarias" className="text-body text-foreground mb-6 text-center flex w-full justify-center gap-4 items-center">
            Revisões necessárias
          </h3>
          <div role="group" aria-labelledby="revisoes-necessarias" className="flex flex-col">
            {revisoes.map((check) => (
              <CaixaDeRevisao
                key={check.name}
                control={control}
                name={check.name}
                label={check.title}
                disabled={!geo ? false : !editing}
              />
            ))}
          </div>
          <div className="flex flex-col gap-2 my-4">
            {btns.map((btn, index) => {
              if (editing === btn.editing) {
                return (
                  <Button variant={btn.variant ?? "primary"} size="lg"
                    disabled={btn.status ? geo.status === btn.status : false}
                    key={index}
                    className={cn(btn.className, "w-full")}
                    onClick={btn.onClick}
                    type={btn.type}
                  >
                    {btn.children}
                  </Button>
                );
              }
            })}
          </div>
        </div>
      </form>
      {ModalRefused()}
      {ModalComeBack()}
    </div>
  );
}
export default ModalEditDashGeo;
