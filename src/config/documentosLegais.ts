/*
  tickets/090: os PDFs ficam só no servidor de produção (pasta /docs, fora do
  build). O endereço é completo para abrir também em homol e em dev.
  ⚠️ O nome do arquivo tem "_", não espaço: nome errado não dá 404, devolve o
  index.html e a pessoa vê "Página não encontrada".
*/
const DOCS = "https://vcnafacul.com.br/docs";

export const TERMOS_DE_USO_URL = `${DOCS}/Termos_de_Uso.pdf`;
export const POLITICA_DE_PRIVACIDADE_URL = `${DOCS}/Pol%C3%ADtica_de_Privacidade.pdf`;
