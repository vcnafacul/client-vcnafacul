import { POLITICA_DE_PRIVACIDADE_URL } from "@/config/documentosLegais";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const hiddenCookieBar = () => {
  const cookieBarStatus = window.localStorage.getItem("lgpd_status");
  const cookieUpdatedAt = window.localStorage.getItem("lgpd_updated_at");
  const today = Date.now();

  if (!cookieBarStatus) return false;

  const diffDates = today - parseInt(cookieUpdatedAt || "0");
  const diffDays = Math.floor(diffDates / (1000 * 60 * 60 * 24));
  if (cookieBarStatus === "rejected" && diffDays >= 5) {
    return false;
  }

  return true;
};

export function CookieBar() {
  const [isInvisible, setIsInvisible] = useState(hiddenCookieBar());

  const setLgpdStatus = (value: string) => {
    const today = Date.now();
    window.localStorage.setItem("lgpd_status", value);
    window.localStorage.setItem("lgpd_updated_at", today.toString());
    setIsInvisible(true);
  };

  return (
    <div className={`mx-4 sm:mx-0 sm:max-w-5xl right-0 bottom-4 z-header print:hidden ${isInvisible ? "hidden" : "fixed"}`}>
      <div className="flex flex-col gap-4 py-2 bg-muted rounded-sm shadow-md sm:p-4 sm:mx-10 ">
        <div className="flex">
          <span className="mx-4 italic text-body sm:mx-10 ">
            "Nós utilizamos cookies e outras tecnologias semelhantes para
            melhorar sua experiência em nossos serviços, personalizar nossa
            publicidade e recomendar conteúdo de seu interesse. Ao utilizar
            nossos serviços, você aceita a política de monitoramento de cookies.
            Para mais informações, consulte nossa
            <a
              className="w-60"
              href={POLITICA_DE_PRIVACIDADE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="pl-1 font-extrabold text-foreground">
                Política de Privacidade
              </span>
            </a>
            "
          </span>
        </div>
        <div className="flex items-center justify-end gap-4 mx-4">
          <div className="w-32 md:w-60">
            <Button className="w-full" variant="primary" size="lg"
              onClick={() => {
                setLgpdStatus("rejected");
              }}
            >
              <span className="flex justify-center w-full">Rejeitar</span>
            </Button>
          </div>
          <div className="w-32 md:w-60">
            <Button className="w-full" variant="primary" size="lg"
              onClick={() => {
                setLgpdStatus("accepted");
              }}
            >
              <span className="flex justify-center w-full">Aceitar</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
