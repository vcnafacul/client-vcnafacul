import ModalCreateDashGeo from "@/pages/dashGeo/modals/modalCreateDashGeo";
import ModalEditDashGeo from "@/pages/dashGeo/modals/modalEditDashGeo";
import { Geolocation } from "@/types/geolocation/geolocation";
import { TypeMarker } from "@/types/map/marker";

/** Cursinho salvo num bairro, longe do centro do CEP (o caso do card do pin). */
const cursinhoNoBairro = {
  id: "geo1",
  name: "Cursinho Popular do Bairro",
  type: TypeMarker.geo,
  category: "Gratuito",
  latitude: -21.9801,
  longitude: -47.8832,
  cep: "13560001",
  street: "Rua do Bairro",
  number: "100",
  neighborhood: "Jardim Exemplo",
  city: "São Carlos",
  state: "SP",
  phone: "1633334444",
  whatsapp: "",
  email: "contato@cursinhodobairro.org.br",
  site: "",
  instagram: "",
  facebook: "",
  youtube: "",
  linkedin: "",
  twitter: "",
  tiktok: "",
  reportAddress: false,
  reportContact: false,
  reportOther: false,
  status: 1,
} as unknown as Geolocation;

export function EditarCursinho() {
  return (
    <ModalEditDashGeo
      isOpen
      rawGeo={cursinhoNoBairro}
      handleClose={() => {}}
      updateStatus={() => {}}
      updateGeo={() => {}}
    />
  );
}

export function CriarCursinho() {
  return <ModalCreateDashGeo isOpen type={TypeMarker.geo} handleClose={() => {}} createGeo={() => {}} />;
}
