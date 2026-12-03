import { SidebarProvider } from "@/components/ui/sidebar";
import { render, screen } from "@testing-library/react";
import { GraduationCap } from "lucide-react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SubDashCard from ".";

const Icone = () => null;

const renderizar = (
  caminho: string,
  link: string,
  blank = false,
  icon: React.FunctionComponent<React.SVGProps<SVGSVGElement>> = Icone,
) =>
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <SidebarProvider>
        <SubDashCard
          blank={blank}
          subCardInfo={{ icon, alt: "x", text: "Item", link }}
        />
      </SidebarProvider>
    </MemoryRouter>,
  );

const item = () => screen.getByRole("link", { name: "Item" });

describe("SubDashCard — página atual", () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as never;
  });

  it("destaca o item da página aberta", () => {
    renderizar("/dashboard/turmas", "/dashboard/turmas");

    expect(item()).toHaveAttribute("aria-current", "page");
    expect(item()).toHaveClass("text-foreground");
  });

  it("subpágina (detalhe) também acende o item", () => {
    renderizar("/dashboard/turmas/abc123", "/dashboard/turmas");

    expect(item()).toHaveClass("text-foreground");
  });

  it("outra página não destaca", () => {
    renderizar("/dashboard/colaboradores", "/dashboard/turmas");

    expect(item()).not.toHaveAttribute("aria-current");
    expect(item()).not.toHaveClass("text-foreground");
  });

  it("⚠️ prefixo de texto não conta: suporte-cursinho não acende suporte", () => {
    renderizar("/dashboard/suporte-cursinho", "/dashboard/suporte");

    expect(item()).not.toHaveClass("text-foreground");
  });
});

// tickets/059/04: o fill-* dos desenhos das matérias preenchia os ícones de traço do lucide.
describe("SubDashCard — ícone", () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as never;
  });

  const Desenho = (props: React.SVGProps<SVGSVGElement>) => (
    <svg data-testid="desenho" {...props} />
  );
  const svgDoLucide = () => item().querySelector("svg.lucide")!;
  const classesFillSemCondicao = (el: Element) =>
    [...el.classList].filter((c) => c.startsWith("fill-"));

  it("ícone do lucide fica só no traço, em muted-foreground", () => {
    renderizar("/dashboard/outra", "/dashboard/turmas", false, GraduationCap);

    expect(svgDoLucide()).toBeInTheDocument();
    expect(svgDoLucide()).toHaveClass("text-muted-foreground");
    expect(classesFillSemCondicao(svgDoLucide())).toEqual([]);
  });

  it("ícone do lucide da página aberta fica em primary", () => {
    renderizar("/dashboard/turmas", "/dashboard/turmas", false, GraduationCap);

    expect(svgDoLucide()).toHaveClass("text-primary");
  });

  it("desenho em SVG continua preenchido com a cor do texto", () => {
    renderizar("/dashboard/outra", "/dashboard/turmas", false, Desenho);

    const desenho = screen.getByTestId("desenho");
    expect(desenho).toHaveClass("text-muted-foreground");
    expect(desenho).toHaveClass("[&:not(.lucide)]:fill-current");
  });
});
