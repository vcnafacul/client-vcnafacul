/* eslint-disable @typescript-eslint/no-explicit-any */

import { nomeDaSessao } from "@/utils/nomeDaSessao";
import { Geolocation } from "@/types/geolocation/geolocation";
import { useEffect, useState } from "react";

import MapBox from "@/components/molecules/mapBox";
import { ModalProps } from "@/types/modal";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/store/auth";
import { TypeMarker } from "@/types/map/marker";
import { getStatusIcon } from "@/utils/getStatusIcon";
import { LatLngTuple } from "leaflet";
import { useForm } from "react-hook-form";
import { Marker, useMap, useMapEvents } from "react-leaflet";

import { stateOptions } from "@/pages/register/data";
import { fetchAddressByCep } from "@/services/geolocation/fetchAddressByCep";
import { phoneMask } from "@/utils/phoneMask";
import { useCepDoMapa } from "@/hooks/useCepDoMapa";
import {
  AddressResponse,
  getCepByLatAndLon,
} from "@/services/geolocation/getCepByLatAndLon";
import { yupResolver } from "@hookform/resolvers/yup";
import leaflet from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { toast } from "@/lib/toast";
import * as yup from "yup";
import { socialLinksSchema } from "@/utils/socialLinks";
import { ReactComponent as PointIcon } from "../../../assets/images/home/univ_public.svg";
import { prepCourseInfo } from "../data";
import { PrepCourseInfo } from "./modalEditDashGeo/Fields/prepCourseInfo";
import { LocationAutocomplete } from "@/components/molecules/googleMapsProvider/LocationAutocomplete";
import { getLocationInformationByPlaceId as getPlaceInformationByPlaceId } from "@/services/places/getLocationInformationByPlaceId";
import { PlacesDetailsOutput } from "@/dtos/places/placesDetailsOutput";

interface ModalEditDashGeoProps extends ModalProps {
  createGeo: (geo: Geolocation) => void;
  isOpen: boolean;
  type: TypeMarker;
}

function ModalEditDashGeo({
  handleClose,
  createGeo,
  isOpen,
  type = TypeMarker.univPublic,
}: ModalEditDashGeoProps) {
  const [selectedPosition, setSelectedPosition] = useState<number[]>([
    -21.4638407, -47.0065925,
  ]);
  const [geo, setGeo] = useState<Geolocation>({ type: type } as Geolocation);
  const [useCep, setUseCep] = useState<boolean>(false);

  const schema = yup.object().shape({
    name: yup.string().required("Nome é obrigatório"),
    category: yup.string().when("type", {
      is: (value: TypeMarker) => value == TypeMarker.geo,
      then: () => yup.string().required("Categoria é obrigatória"),
      otherwise: () => yup.string().notRequired(),
    }),
    cep: yup.string().required("CEP é obrigatório"),
    street: yup.string().required("Logradouro é obrigatório"),
    number: yup.string().required("Número é obrigatório"),
    complement: yup.string(),
    neighborhood: yup.string().required("Bairro é obrigatório"),
    city: yup.string().required("Cidade é obrigatória"),
    state: yup.string().required("Estado é obrigatório"),
    phone: yup.string().nullable(),
    whatsapp: yup.string().nullable(),
    email: yup.string().email("Email inválido"),
    ...socialLinksSchema,
    userPhone: yup
      .string()
      .required("Seu telefone é obrigatório")
      .matches(/^(\D*\d){10,11}\D*$/, "Telefone inválido"),
    type: yup.number().default(type),
    campus: yup.string().when("type", {
      is: (value: TypeMarker) => value == TypeMarker.univPublic,
      then: () => yup.string().required("Campus é obrigatória"),
      otherwise: () => yup.string().notRequired(),
    }),
    alias: yup.string().when("type", {
      is: (value: TypeMarker) => value == TypeMarker.univPublic,
      then: () => yup.string().required("Sigla é obrigatória"),
      otherwise: () => yup.string().notRequired(),
    }),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitted },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const cep = watch("cep");

  const {
    data: { user, token },
  } = useAuthStore();

  // Ao digitar cep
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
        ...geo,
        latitude,
        longitude,
      };
    }
    setGeo(newGeo);
  };

  // Só o CEP digitado busca o endereço (e, sem localização manual, move o pin):
  // o do clique no mapa e o da busca do Google não (useCepDoMapa).
  const { marcarCepConhecido, novaConsultaDoMapa } = useCepDoMapa(
    cep,
    undefined,
    (digitado, ehAtual) => {
      fetchAddressByCep(digitado)
        .then((data) => ehAtual() && setAddressFromCep(data, digitado))
        .catch((err) => {
          toast.error(err.message || "Erro ao buscar endereço pelo CEP.");
        });
    },
  );

  const setAddressFromMap = (data: AddressResponse) => {
    const cep = data.address.postcode.replace("-", "") || "";
    const city = data.address.city || data.address.town || "";
    const street = data.address.road || "";
    const neighborhood = data.address.suburb || "";
    const state = stateOptions.find((opt) =>
      opt.label.includes(data.address.state),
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
                `Não foi possível buscar as informações do ponto selecionado. ${error.message}`,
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
    return (
      <>
        <MapEvents />
        <Marker
          position={selectedPosition as LatLngTuple}
          alt="novo"
          icon={leaflet.divIcon({
            className: "w-8 h-8",
            html: renderToStaticMarkup(
              <PointIcon className="fill-destructive h-8" />,
            ),
            iconAnchor: [16, 32], // <-- Aqui está o ajuste
          })}
        ></Marker>
        <CenterMap position={selectedPosition as LatLngTuple} />
      </>
    );
  };

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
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
    register("alias");
  }, [register]);

  const handleCreate = async (body: any) => {
    if (!selectedPosition[0] || !selectedPosition[1])
      return toast.error("Selecione um ponto no mapa");
    createGeo({
      ...body,
      latitude: selectedPosition[0],
      longitude: selectedPosition[1],
      userFullName: nomeDaSessao(user),
      userConnection: "Membro do Projeto",
      userPhone: body.userPhone.replace(/\D/g, ""),
      userEmail: user.email,
    } as Geolocation);
  };

  const mySetValue = (field: any, value: any) => {
    setValue(field, value);
    setGeo({
      ...geo,
      [field]: value,
    });
  };

  const handleSelectSearchPlace = async (placeId: string) => {
    const toastId = toast.loading("Buscando dados do local no Google…");

    try {
      const placeDetails = (await getPlaceInformationByPlaceId(
        token,
        placeId,
      )) as PlacesDetailsOutput;

      const patch: Partial<Record<string, any>> = {};

      const put = (field: string, value: any) => {
        if (value !== undefined && value !== null && value !== "") {
          patch[field] = value;
          setValue(field as any, value);
        }
      };

      put("name", placeDetails.name);
      // o ponto do Google é mais preciso que o centro do CEP: não mover o pin
      if (placeDetails.cep) marcarCepConhecido(placeDetails.cep);
      put("cep", placeDetails.cep);
      put("street", placeDetails.street);
      put("number", placeDetails.number);
      put("complement", placeDetails.complement);
      put("neighborhood", placeDetails.neighborhood);
      put("city", placeDetails.city);
      put("state", placeDetails.state);
      put("phone", placeDetails.phone);
      put("site", placeDetails.site);

      setGeo((prev) => ({ ...prev, ...patch }));

      if (placeDetails.lat != null || placeDetails.lng != null) {
        setGeo((prev) => ({
          ...prev,
          latitude: placeDetails.lat ?? prev.latitude,
          longitude: placeDetails.lng ?? prev.longitude,
        }));

        setSelectedPosition([
          placeDetails.lat ?? geo.latitude,
          placeDetails.lng ?? geo.longitude,
        ]);
      }

      toast.update(toastId, {
        render: "Dados do cursinho preenchidos com sucesso.",
        type: "success",
        isLoading: false,
        autoClose: 3000,
        closeOnClick: true,
      });
    } catch {
      toast.update(toastId, {
        render:
          "Não foi possível preencher os dados automaticamente. Tente novamente.",
        type: "error",
        isLoading: false,
        autoClose: 4000,
        closeOnClick: true,
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && handleClose?.()}>
      <DialogContent
        size="full"
        aria-describedby={undefined}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-4">
            Informação do Cursinho {getStatusIcon(geo.status)}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="-mx-1 px-1 pt-2">
          <form
            id="form-create-geo"
            noValidate
            className="flex flex-col md:flex-row gap-4"
            onSubmit={handleSubmit(handleCreate)}
          >
            <div className="w-full">
              <LocationAutocomplete
                onPlaceLoaded={(placeId) => handleSelectSearchPlace(placeId)}
              />
              <PrepCourseInfo
                form={prepCourseInfo}
                setValue={mySetValue}
                errors={errors}
                edit={true}
                geo={geo}
              />
            </div>

            <div className="w-full flex flex-col gap-4">
              <h2 className="text-h1 text-foreground mb-6 text-center">Endereço do Cursinho</h2>
              <MapBox
                className="h-80 sm:h-[100vh] sm:max-h-[530px] w-full border border-border z-0"
                zoom={14}
                center={[selectedPosition[0], selectedPosition[1]]}
                markers={[]}
                mapEvent={Event()}
              />
              <div className="flex items-center justify-start gap-4">
                <input
                  id="usar-cep-create"
                  type="checkbox"
                  checked={useCep}
                  onChange={(e) => setUseCep(e.target.checked)}
                />
                <label htmlFor="usar-cep-create">
                  Definir localização manualmente
                </label>
              </div>
              <Field
                label="Seu telefone para contato"
                required
                error={errors.userPhone?.message}
              >
                <Input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phoneMask(watch("userPhone"))}
                  onChange={(e) =>
                    setValue("userPhone", e.target.value, {
                      shouldValidate: isSubmitted,
                    })
                  }
                />
              </Field>
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="submit" form="form-create-geo">
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export default ModalEditDashGeo;
