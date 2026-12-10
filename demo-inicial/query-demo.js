// Executado pelo mongosh.
const demoDb = db.getSiblingDB("repassa");

// Usamos uma paráfrase para testar a recuperação por significado:
// a pergunta não tem nenhuma palavra principal do trecho esperado.
const pergunta = "Não lembro o segredo que uso para entrar. Como posso trocar?";

print(`Pergunta: ${pergunta}`);

// Pipeline de agregação: executa a busca e depois projeta um resultado, poderia ter sort e outros passos também ao final
const resultados = demoDb.chunks.aggregate([
  {
    $vectorSearch: {
      index: "chunks_autoembed", // nome do índice que criamos
      path: "conteudo", // campo indexado com autoEmbed onde buscamos o conteúdo semanticamente semelhante
      query: { text: pergunta }, // mongodb gera o embedding da pergunta automaticamente
      model: "voyage-4",
      filter: { bcId: "produto-demo" }, // restringe a uma base de conhecimento especifica
      numCandidates: 100, // orçamento de candidatos de busca aproximada, valores menores, menor latência?
      limit: 3 // retorna os três resultados mais próximos
    }
  },
  {
    $project: { // projeção básica
      _id: 0,
      titulo: 1,
      conteudo: 1,
      fonte: 1,
      secao: 1,
      score: { $meta: "vectorSearchScore" } // inclui a pontuação calculada pela busca vetorial, indica a proximidade
    }
  }
]).toArray();

printjson(resultados);