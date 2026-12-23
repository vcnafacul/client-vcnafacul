/* eslint-disable @typescript-eslint/no-explicit-any */
import { Geolocation } from "@/types/geolocation/geolocation";
import { TypeMarker } from "@/types/map/marker";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchAddressByCep } = vi.hoisted(() => ({ fetchAddressByCep: vi.fn() }));
vi.mock("@/services/geolocation/fetchAddressByCep", () => ({
  fetchAddressByCep: (cep: string) => fetchAddressByCep(cep),
}));
vi.mock("@/services/geolocation/getCepByLatAndLon", () => ({
  getCepByLatAndLon: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), info: vi.fn() } }));
// O mapa (leaflet) não roda no jsdom; o que importa aqui é o CEP.
vi.mock("@/components/molecules/mapBox", () => ({ default: () => null }));
// Dublê dos campos: só o CEP, que grava no form como o campo de verdade.
vi.mock("./Fields/prepCourseInfo", () => ({
  PrepCourseInfo: ({ setValue, edit }: any) => (
    <input
      aria-label="CEP"
      disabled={!edit}
      onChange={(e) => setValue("cep", e.target.value)}
    />
  ),
}));

import ModalEditDashGeo from ".";

const rawGeo = {
  id: "geo1",
  name: "Cursinho do Bairro",
  type: TypeMarker.geo,
  latitude: -21.9801,
  longitude: -47.8832,
  cep: "13560001",
  street: "Rua do Bairro",
  status: 1,
} as unknown as Geolocation;

const abrir = () =>
  render(
    <ModalEditDashGeo
      isOpen
      rawGeo={rawGeo}
      handleClose={() => {}}
      updateStatus={() => {}}
      updateGeo={() => {}}
    />,
  );

const digitarCep = (cep: string) =>
  fireEvent.change(screen.getByLabelText("CEP"), { target: { value: cep } });

describe("ModalEditDashGeo — o CEP salvo não move o pin", () => {
  beforeEach(() =>
    fetchAddressByCep.mockReset().mockResolvedValue({
      street: "Praça Central",
      location: { coordinates: { latitude: "-22", longitude: "-47.9" } },
    }),
  );

  it("abrir a edição não busca o CEP salvo; o ponto salvo fica", async () => {
    abrir();
    fireEvent.click(screen.getByText("Editar"));
    await Promise.resolve();
    expect(fetchAddressByCep).not.toHaveBeenCalled();
    expect(screen.getByText("lat: -21.9801")).toBeInTheDocument();
  });

  it("CEP digitado busca uma vez e leva o pin para o CEP", async () => {
    abrir();
    fireEvent.click(screen.getByText("Editar"));
    digitarCep("01310100");
    await waitFor(() => expect(screen.getByText("lat: -22")).toBeInTheDocument());
    expect(fetchAddressByCep).toHaveBeenCalledTimes(1);
    expect(fetchAddressByCep).toHaveBeenCalledWith("01310100");
  });

  it("Descartar alterações devolve o CEP salvo sem buscar de novo", async () => {
    abrir();
    fireEvent.click(screen.getByText("Editar"));
    digitarCep("01310100");
    await waitFor(() => expect(screen.getByText("lat: -22")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Voltar"));
    fireEvent.click(await screen.findByRole("button", { name: "Descartar alterações" }));

    await waitFor(() => expect(screen.getByText("lat: -21.9801")).toBeInTheDocument());
    expect(fetchAddressByCep).toHaveBeenCalledTimes(1);
  });
});
