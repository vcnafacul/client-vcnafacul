import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const foto = vi.hoisted(() => ({ get: vi.fn() }));
const ctx = vi.hoisted(() => ({ volunteers: [] as unknown[] }));
vi.mock("@/services/prepCourse/collaborator/get-photo", () => ({
  getPhotoCollaborator: foto.get,
}));
vi.mock("@/services/prepCourse/partnerLogos", () => ({
  getPartnerPrepCourseLogos: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/context/homeContext", () => ({
  useHomeContext: () => ({
    supporters: { title: "Apoiadores", subtitle: "", sponsors: [] },
    volunteers: ctx.volunteers,
    prepCourse: [],
  }),
}));
vi.mock("@/components/molecules/carousel", () => ({
  default: ({ childrens }: { childrens?: React.ReactNode[] }) => <div>{childrens}</div>,
}));

// O componente fica em components/organisms (pasta congelada pelo guard do DS):
// o teste mora aqui, na única página que o usa (/home-legacy).
import Supporters from "@/components/organisms/supporters";

const colaborador = (name: string, image: string) => ({
  name,
  image,
  description: "",
  alt: `foto ${name}`,
  actived: true,
});

describe("Supporters: foto de colaborador (tickets/070)", () => {
  beforeEach(() => {
    foto.get.mockReset();
    vi.stubEnv("VITE_FTP_PROFILE", "https://ftp.test");
    URL.createObjectURL = vi.fn(() => "blob:foto");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("foto nova (só no R2): não tenta o FTP enquanto a api responde, e aparece depois", async () => {
    let responder!: (b: Blob) => void;
    foto.get.mockReturnValue(new Promise<Blob>((r) => (responder = r)));
    ctx.volunteers = [colaborador("Ana", "collaborators/ana.jpg")];
    render(<Supporters />);

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "foto Ana" })).toBeNull();

    await act(async () => responder(new Blob(["x"])));
    expect(await screen.findByRole("img", { name: "foto Ana" })).toHaveAttribute("src", "blob:foto");
  });

  it("foto antiga que não está nem na api nem no FTP: o cartão sai", async () => {
    foto.get.mockRejectedValue(new Error("404"));
    ctx.volunteers = [colaborador("Bruno", "bruno.jpg"), colaborador("Carla", "collaborators/carla.jpg")];
    render(<Supporters />);

    const img = await screen.findByRole("img", { name: "foto Bruno" });
    expect(img).toHaveAttribute("src", "https://ftp.test/bruno.jpg");
    fireEvent.error(img);

    await waitFor(() => expect(screen.queryByText("Bruno")).toBeNull());
  });

  it("foto nova que a api não acha: o cartão sai depois de carregar", async () => {
    ctx.volunteers = [colaborador("Carla", "collaborators/carla.jpg"), colaborador("Ana", "collaborators/ana.jpg")];
    foto.get.mockImplementation((key: string) =>
      key.includes("ana") ? Promise.resolve(new Blob(["x"])) : Promise.reject(new Error("404")),
    );
    render(<Supporters />);

    await waitFor(() => expect(screen.queryByText("Carla")).toBeNull());
    expect(await screen.findByRole("img", { name: "foto Ana" })).toBeInTheDocument();
  });
});
