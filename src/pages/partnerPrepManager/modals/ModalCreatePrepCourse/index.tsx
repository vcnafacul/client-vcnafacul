import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { funcoesValidas } from "@/lib/perfis";
import { getGeoByName, SearchGeo } from "@/services/geolocation/getGeoByName";
import {
  createPrepCourse,
  RepresentativeConflict,
} from "@/services/prepCourse/prepCourse/representative";
import { useAuthStore } from "@/store/auth";
import { PartnerPrepCourse } from "@/types/partnerPrepCourse/partnerPrepCourse";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { OtherPrepCourseNotice } from "../representative/OtherPrepCourseNotice";
import { RepresentativeRolesField } from "../representative/RepresentativeRolesField";
import { avisarEnvio } from "../representative/textos";
import { useRepresentativeRoles } from "../representative/useRepresentativeRoles";

const FORM = "cadastro-de-cursinho";

export interface ModalCreateProps {
  handleClose?: () => void;
  isOpen: boolean;
  onSuccess: (prep: PartnerPrepCourse) => void;
}

export const ModalCreatePrepCourse = ({
  isOpen,
  handleClose,
  onSuccess,
}: ModalCreateProps) => {
  const {
    data: { token },
  } = useAuthStore();

  const lista = useRepresentativeRoles();
  const [email, setEmail] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [conflito, setConflito] = useState<RepresentativeConflict | null>(null);

  // Estados para busca de geolocalização
  const [geoSearchTimeout, setGeoSearchTimeout] =
    useState<NodeJS.Timeout | null>(null);
  const [geoSearchResults, setGeoSearchResults] = useState<SearchGeo[]>([]);
  const [showGeoDropdown, setShowGeoDropdown] = useState<boolean>(false);
  const [isGeoSearching, setIsGeoSearching] = useState<boolean>(false);
  const [selectedGeo, setSelectedGeo] = useState<SearchGeo | null>(null);
  const [geoName, setGeoName] = useState<string>("");

  // Função para buscar geolocalizações
  const searchGeos = async (name: string) => {
    if (name.length < 2) {
      setGeoSearchResults([]);
      setShowGeoDropdown(false);
      return;
    }

    setIsGeoSearching(true);
    try {
      const results = await getGeoByName(token, name);
      setGeoSearchResults(results);
      setShowGeoDropdown(true);
    } catch (error) {
      console.error("Erro ao buscar geolocalizações:", error);
      setGeoSearchResults([]);
      setShowGeoDropdown(false);
    } finally {
      setIsGeoSearching(false);
    }
  };

  // Função para lidar com mudança no input de geolocalização
  const handleGeoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setGeoName(value);
    // o texto mudou: a escolha anterior não vale mais
    setSelectedGeo(null);

    // Limpar timeout anterior
    if (geoSearchTimeout) {
      clearTimeout(geoSearchTimeout);
    }

    // Definir novo timeout para busca
    const timeout = setTimeout(() => {
      searchGeos(value);
    }, 500);

    setGeoSearchTimeout(timeout);
  };

  // Função para selecionar geolocalização
  const selectGeo = (geo: SearchGeo) => {
    setSelectedGeo(geo);
    setGeoName(geo.name);
    setShowGeoDropdown(false);
    setGeoSearchResults([]);
  };

  const pronto = !!selectedGeo && !!email.trim() && funcoesValidas(roleIds);

  const criar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!pronto || enviando) return;
    setEnviando(true);
    try {
      const prep = await createPrepCourse(token, {
        geoId: selectedGeo.id,
        representativeEmail: email.trim(),
        roleIds,
      });
      if (prep.representativeInvite) {
        avisarEnvio(
          prep.representativeInvite,
          `Cursinho criado. Convite enviado para ${prep.representativeInvite.email}.`,
        );
      } else {
        toast.success("Cursinho criado.");
      }
      onSuccess(prep);
    } catch (e) {
      if (e instanceof RepresentativeConflict) setConflito(e);
      else toast.error((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  // Cleanup dos timeouts
  useEffect(() => {
    return () => {
      if (geoSearchTimeout) {
        clearTimeout(geoSearchTimeout);
      }
    };
  }, [geoSearchTimeout]);

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && handleClose?.()}>
      {/* R32: tem formulário, clicar fora não fecha. */}
      <DialogContent
        size="lg"
        aria-describedby={undefined}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Cadastro de Cursinho</DialogTitle>
        </DialogHeader>
        <DialogBody className="px-0.5">
          <form id={FORM} onSubmit={criar} className="flex flex-col gap-5 pb-1">
            {/* Campo Geolocalização com busca */}
            <div className="relative">
              <Field label="Geolocalização" required>
                <Input
                  id="geo"
                  type="text"
                  autoComplete="off"
                  value={geoName}
                  onChange={handleGeoChange}
                  placeholder="Digite o nome da geolocalização..."
                  // sempre presente: se sumisse, o Input remontaria e perderia o foco
                  trailing={
                    <span className="flex w-4">
                      {isGeoSearching && <Spinner size="inline" />}
                    </span>
                  }
                />
              </Field>

              {/* Dropdown de resultados */}
              {showGeoDropdown && geoSearchResults.length > 0 && (
                <div className="absolute z-raised w-full mt-1 bg-white border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {geoSearchResults.map((geo) => (
                    <button
                      type="button"
                      key={geo.id}
                      className="block w-full text-left px-3 py-2 hover:bg-muted cursor-pointer border-b border-border last:border-b-0"
                      onClick={() => selectGeo(geo)}
                    >
                      <span className="block font-medium text-body text-foreground">
                        {geo.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Field
              label="E-mail do representante"
              hint="O convite vai para este e-mail e vale 7 dias."
              required
            >
              <Input
                type="email"
                inputMode="email"
                autoComplete="off"
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <RepresentativeRolesField
              lista={lista}
              idPrefixo="novo"
              titulo="Perfis do representante"
              marcadas={roleIds}
              onChange={setRoleIds}
              avisarSemGestao
            />
          </form>
        </DialogBody>

        <DialogFooter>
          <Button type="submit" form={FORM} disabled={!pronto || enviando}>
            {enviando ? "Cadastrando…" : "Confirmar cadastro"}
          </Button>
        </DialogFooter>

        <OtherPrepCourseNotice
          conflito={conflito}
          email={email.trim()}
          onClose={() => setConflito(null)}
        />
      </DialogContent>
    </Dialog>
  );
};
