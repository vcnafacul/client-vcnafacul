import { useEffect, useRef } from "react";

/**
 * CEP × pin do mapa no cadastro do Localiza Cursinho (público e painel).
 *
 * Só o CEP **digitado** chama `aoDigitarCep` (que busca o endereço e, sem a caixa
 * "Definir localização manualmente", leva o pin para o CEP). Não contam como
 * digitado: o CEP que já veio carregado (voltar de etapa, abrir a edição no
 * painel) e o que o clique no mapa preencheu — antes, os dois moviam o pin para
 * o centro do CEP e a marcação da pessoa se perdia.
 *
 * CEP digitado e clique no mapa dividem o mesmo contador de consultas: a resposta
 * que chega depois de uma ação mais nova (outro clique, outro CEP) é descartada.
 */
export function useCepDoMapa(
  cep: string | undefined,
  cepInicial: string | undefined,
  aoDigitarCep: (cep: string, ehAtual: () => boolean) => void,
) {
  const cepConhecido = useRef(cepInicial ?? "");
  const consulta = useRef(0);
  const aoDigitar = useRef(aoDigitarCep);
  aoDigitar.current = aoDigitarCep;

  useEffect(() => {
    if (!cep || cep.length !== 8 || cep === cepConhecido.current) return;
    cepConhecido.current = cep;
    const id = ++consulta.current;
    aoDigitar.current(cep, () => id === consulta.current);
  }, [cep]);

  return {
    /** O CEP que entrou sem a pessoa digitar (clique no mapa, descartar edição). */
    marcarCepConhecido: (c: string) => {
      cepConhecido.current = c;
    },
    /**
     * Começa uma consulta do endereço de um clique no mapa. A função devolvida diz
     * se ela ainda é a mais nova: a resposta de um clique (ou de um CEP digitado)
     * anterior não pode sobrescrever o endereço nem mover o pin do clique novo.
     */
    novaConsultaDoMapa: () => {
      const id = ++consulta.current;
      return () => id === consulta.current;
    },
  };
}
