// Executado pelo mongosh
// É o seguno passo apresentado no evento, criamos os índices
// https://www.mongodb.com/docs/vector-search/indexes/vector-search-type/?deployment-type=self&embedding=auto&interface=driver&language=nodejs
const demoDb = db.getSiblingDB("repassa");

const indexName = "chunks_autoembed";

// Confere se já existe
const existente = demoDb.chunks.getSearchIndexes(indexName);

if (existente.length === 0) {
  demoDb.chunks.createSearchIndex(indexName, "vectorSearch", {
    fields: [
      {
        type: "autoEmbed", // gera os embeddings do campo text usando o modelo definido
        modality: "text", // sempre é text
        path: "conteudo", // é o nome do campo no doc que vamos indexar, limite de 32 mil tokens, 26 mil palavras (info do evento)
        model: "voyage-4", 
     
        numDimensions: 1024, // quantidade de entradas que representam cada texto no vetor, o padrão é esse, menos numeros = menos latência
        similarity: "dotProduct" // função que o voyage utiliza para comparar os vetores, 
        // no faq do voyage https://docs.voyageai.com/docs/faq 
        // diz que é a mesma coisa que o 'cosine' que foi o que vimos no evento,
        // mas diz que pode ser calculado mais rapidamente 
      },
      {
        type: "filter", // o filtro para delimitar a busca vetorial a uma base de conhecimento
        path: "bcId"
      }
    ]
  });

  print(`Índice solicitado: ${indexName}`);
}

// imprime os indices criados
printjson(demoDb.chunks.getSearchIndexes(indexName));