import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const foto = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../../../../services/prepCourse/collaborator/get-photo", () => ({
  getPhotoCollaborator: foto.get,
}));

import { VolunteerTile } from "./VolunteerTile";

const abrir = (imageKey: string | null) =>
  render(
    <VolunteerTile
      volunteer={{ id: 1, name: "Ana Souza", role: "Professora", imageKey }}
      index={0}
      forceUniformOnMobile
    />,
  );

describe("VolunteerTile (tickets/070)", () => {
  // O whileInView do motion usa IntersectionObserver, que o jsdom não tem.
  beforeAll(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  beforeEach(() => {
    foto.get.mockReset();
    URL.createObjectURL = vi.fn(() => "blob:foto");
    URL.revokeObjectURL = vi.fn();
  });

  it("com foto: mostra a imagem", async () => {
    foto.get.mockResolvedValue(new Blob(["x"]));
    abrir("collaborators/ana.jpg");
    expect(await screen.findByRole("img", { name: "Ana Souza" })).toHaveAttribute("src", "blob:foto");
  });

  it("foto que não carrega (api e FTP): cartão sem foto, sem imagem quebrada", async () => {
    foto.get.mockRejectedValue(new Error("404"));
    abrir("ana.jpg");
    // Com o FTP configurado a imagem tenta o endereço antigo; o erro dela derruba para o cartão sem foto.
    await waitFor(() => expect(foto.get).toHaveBeenCalled());
    const img = screen.queryByRole("img");
    if (img) fireEvent.error(img);
    await waitFor(() => expect(screen.queryByRole("img")).toBeNull());
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByText("Professora")).toBeInTheDocument();
  });

  it("sem chave de foto: cartão sem foto, sem pedir à api", () => {
    abrir(null);
    expect(foto.get).not.toHaveBeenCalled();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
  });
});
