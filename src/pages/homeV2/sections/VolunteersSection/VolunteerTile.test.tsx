import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const foto = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../../../../services/prepCourse/collaborator/get-photo", () => ({
  getPhotoCollaborator: foto.get,
}));

// O VITE_FTP_PROFILE é lido no topo do módulo: cada teste importa o componente
// de novo, depois de definir (ou não) o FTP.
async function abrir(imageKey: string | null) {
  vi.resetModules();
  const { VolunteerTile } = await import("./VolunteerTile");
  return render(
    <VolunteerTile
      volunteer={{ id: 1, name: "Ana Souza", role: "Professora", imageKey }}
      index={0}
      forceUniformOnMobile
    />,
  );
}

// O cartão sem foto é o único com fundo bg-muted (o com foto usa bg-card).
const cartaoSemFoto = (container: HTMLElement) => container.querySelector(".bg-muted");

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
  afterEach(() => vi.unstubAllEnvs());

  it("com foto: mostra a imagem", async () => {
    foto.get.mockResolvedValue(new Blob(["x"]));
    const { container } = await abrir("collaborators/ana.jpg");
    expect(await screen.findByRole("img", { name: "Ana Souza" })).toHaveAttribute("src", "blob:foto");
    expect(cartaoSemFoto(container)).toBeNull();
  });

  it("api 404 e o FTP também não tem a foto: vira o cartão sem foto", async () => {
    vi.stubEnv("VITE_FTP_PROFILE", "https://ftp.test");
    foto.get.mockRejectedValue(new Error("404"));
    const { container } = await abrir("ana.jpg");

    const img = await screen.findByRole("img", { name: "Ana Souza" });
    expect(img).toHaveAttribute("src", "https://ftp.test/ana.jpg");
    fireEvent.error(img);

    await waitFor(() => expect(screen.queryByRole("img")).toBeNull());
    expect(cartaoSemFoto(container)).not.toBeNull();
  });

  it("api 404 sem FTP configurado: vira o cartão sem foto", async () => {
    vi.stubEnv("VITE_FTP_PROFILE", "");
    foto.get.mockRejectedValue(new Error("404"));
    const { container } = await abrir("ana.jpg");

    await waitFor(() => expect(cartaoSemFoto(container)).not.toBeNull());
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("sem chave de foto: cartão sem foto, sem pedir à api", async () => {
    const { container } = await abrir(null);
    expect(foto.get).not.toHaveBeenCalled();
    expect(cartaoSemFoto(container)).not.toBeNull();
  });
});
