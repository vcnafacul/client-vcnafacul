import { useEffect, useRef } from "react";

/**
 * CEP × pin do mapa no cadastro do Localiza Cursinho (público e painel).
 *
 * Só o CEP **digitado** chama `aoDigitarCep` (que busca o endereço e, sem a caixa
 * "Definir localização manualmente", leva o pin para o CEP). Não contam como
 * digitado: o CEP que já veio carregado (voltar de etapa, abrir a edição no
 * painel) e o que o clique no mapa preencheu — antes, os dois moviam o pin para
 * o centro do CEP e a marcação da pessoa se perdia.
 */
export function useCepDoMapa(
  cep: string | undefined,
  cepInicial: string | undefined,
  aoDigitarCep: (cep: string) => void,
) {
  const cepConhecido = useRef(cepInicial ?? "");
  const consulta = useRef(0);
  const aoDigitar = useRef(aoDigitarCep);
  aoDigitar.current = aoDigitarCep;

  useEffect(() => {
    if (!cep || cep.length !== 8 || cep === cepConhecido.current) return;
    cepConhecido.current = cep;
    aoDigitar.current(cep);
  }, [cep]);

  return {
    /** O CEP que entrou sem a pessoa digitar (clique no mapa, descartar edição). */
    marcarCepConhecido: (c: string) => {
      cepConhecido.current = c;
    },
    /**
     * Começa uma consulta do endereço de um clique no mapa. A função devolvida diz
     * se ela ainda é a mais nova: com dois cliques seguidos, a resposta do
     * primeiro não pode sobrescrever o endereço do segundo.
     */
    novaConsultaDoMapa: () => {
      const id = ++consulta.current;
      return () => id === consulta.current;
    },
  };
}
