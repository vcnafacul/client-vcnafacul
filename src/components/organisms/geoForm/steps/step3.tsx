/* eslint-disable @typescript-eslint/no-explicit-any */
import { yupResolver } from "@hookform/resolvers/yup";
import leaflet, { LatLngTuple } from "leaflet";
import { useEffect, useState } from "react";
import { useCepDoMapa } from "@/hooks/useCepDoMapa";
import { renderToStaticMarkup } from "react-dom/server";
import { useForm } from "react-hook-form";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { toast } from "@/lib/toast";
import * as yup from "yup";
import { InferType } from "yup";
import { EachStepProps } from "..";
import { ReactComponent as PointIcon } from "../../../../assets/images/home/univ_public.svg";
import { stateOptions } from "../../../../pages/register/data";
import {
  AddressResponse,
  getCepByLatAndLon,
} from "../../../../services/geolocation/getCepByLatAndLon";
import { CreateGeolocation } from "../../../../types/geolocation/geolocation";
import { Button } from "@/components/ui/button";
import MapBox from "../../../molecules/mapBox";
import Form from "../../form";

function Step3Geo({
  title,
  subtitle,
  form,
  updateData,
  handleBack,
  dataGeo,
  localizacaoManual,
  aoMudarLocalizacaoManual,
}: EachStepProps) {
  const [selectedPosition, setSelectedPosition] = useState<number[]>([
    dataGeo?.latitude || 0,
    dataGeo?.longitude || 0,
  ]);
  // A caixa "Definir localização manualmente" começa como estava (o GeoForm
  // guarda): voltar de etapa desmontava esta etapa e ela voltava desmarcada.
  const [useCep, setUseCepLocal] = useState(localizacaoManual ?? false);
  const setUseCep = (marcada: boolean) => {
    setUseCepLocal(marcada);
    aoMudarLocalizacaoManual?.(marcada);
  };

  const schema = yup
    .object()
    .shape({
      cep: yup
        .string()
        .required("Por favor, preencha o um CEP válido")
        .matches(/[0-9]{8}/, { message: "Digite o CEP no formato XXXXXXXX" }),
      street: yup.string().required("Campo Obrigatório"),
      number: yup.string().required("Campo Obrigatório"),
      neighborhood: yup.string().required("Campo Obrigatório"),
      city: yup.string().required("Campo Obrigatório"),
      state: yup.string().required("Campo Obrigatório"),
    })
    .required();

  type Address = InferType<typeof schema>;

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    watch,
    reset,
  } = useForm({
    resolver: yupResolver(schema),
  });

  const cep = watch("cep");

  useEffect(() => {
    setSelectedPosition([dataGeo?.latitude || 0, dataGeo?.longitude || 0]);
    const formData = {
      ...dataGeo,
      latitude: selectedPosition[0],
      longitude: selectedPosition[1],
    };
    reset(formData);
  }, [dataGeo, reset]);

  function handleForm(data: Address) {
    updateData!({
      ...data,
      latitude: selectedPosition[0],
      longitude: selectedPosition[1],
    });
  }

  const setAddressFromMap = (data: AddressResponse) => {
    setValue("cep", data.address.postcode.replace("-", "") || "");
    setValue("city", data.address.city || data.address.town || "");
    setValue("street", data.address.road || "");
    setValue("neighborhood", data.address.suburb || "");
    setValue(
      "state",
      stateOptions.find((opt) => opt.label.includes(data.address.state))
        ?.value as string
    );
  };

  const setAddressFromCep = (data: any) => {
    setValue("street", data.street || "");
    setValue("neighborhood", data.neighborhood || "");
    setValue("city", data.city || "");
    setValue("state", data.state || "");
    if (
      !useCep &&
      data.location?.coordinates?.latitude &&
      data.location?.coordinates?.longitude
    ) {
      setSelectedPosition([
        parseFloat(data.location.coordinates.latitude),
        parseFloat(data.location.coordinates.longitude),
      ]);
    }
  };

  const fetchAddressByCep = async (cep: string) => {
    try {
      const response = await fetch(
        `https://brasilapi.com.br/api/cep/v2/${cep}`
      );
      if (!response.ok) throw new Error("CEP não encontrado.");
      return await response.json();
    } catch (error: any) {
      toast.error(error.message || "Erro ao buscar endereço pelo CEP.");
    }
  };

  const { marcarCepConhecido, novaConsultaDoMapa } = useCepDoMapa(
    cep,
    dataGeo?.cep,
    (digitado, ehAtual) => {
      fetchAddressByCep(digitado).then(
        (data) => data && ehAtual() && setAddressFromCep(data),
      );
    },
  );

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
        } else {
          <Marker
            position={selectedPosition as LatLngTuple}
            alt="novo"
            icon={leaflet.divIcon({
              className: "w-8 h-8",
              html: renderToStaticMarkup(
                <PointIcon className="fill-destructive h-7" />
              ),
              iconAnchor: [16, 32], // <-- Aqui está o ajuste
            })}
          ></Marker>;
        }
      },
    });
    return null;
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
            html: renderToStaticMarkup(<PointIcon className="fill-destructive h-8" />),
            iconAnchor: [16, 32], // <-- Aqui está o ajuste
          })}
        ></Marker>
        <CenterMap position={selectedPosition as LatLngTuple} />
      </>
    );
  };

  return (
    <div className="my-10 z-sticky">
      <h1 className="text-h1 text-foreground mb-6 text-center">{title}</h1>
      <p className="text-body text-foreground mb-6 text-center text-wrap mx-10">
        {subtitle}
      </p>
      <form
        noValidate
        className="w-full max-w-lg mx-auto"
        onSubmit={handleSubmit(handleForm)}
      >
        <MapBox
          className="h-80 border border-border z-0"
          zoom={15}
          markers={[]}
          mapEvent={Event()}
        />
        <div className="flex items-center gap-4 my-4">
          <input
            id="localizacao-manual"
            type="checkbox"
            checked={useCep}
            onChange={(e) => setUseCep(e.target.checked)}
          />
          <label htmlFor="localizacao-manual">Definir localização manualmente</label>
        </div>
        <Form
          className="flex flex-col gap-4 my-4 w-full"
          formFields={form.map((f) => {
            f.defaultValue = dataGeo![f.id as keyof CreateGeolocation] || "";
            return f;
          })}
          control={control}
        />
        <div className="flex gap-4">
          <Button className="w-full" variant="primary" size="lg"
            type="button"
            onClick={() =>
              handleBack!({
                ...getValues(),
                latitude: selectedPosition[0],
                longitude: selectedPosition[1],
              })
            }
          >
            Voltar
          </Button>
          <Button className="w-full" variant="primary" size="lg" type="submit">Continuar</Button>
        </div>
      </form>
    </div>
  );
}

export default Step3Geo;
