// Executado pelo mongosh, não pelo Node.
// Esse é o primeiro passo: inserir nossa base de conhecimento
const demoDb = db.getSiblingDB("repassa");
// bcId: base de conhecimento id, a ideia é ter um identificador, 
// para filtrar as buscas delimitando os documentos consultados em fronteiras conhecidas
// tipo: a parte de um produto ou outro produto
const bcId = "produto-demo";

// Inserimos em chunks, tal como recomendado no evento
// Um chunk é um trecho do documento que pode ser recuperado individualmente, um pedaço
// Eventualmente implementamos fonte para pegar um documento grande e dividi-lo em chunks assim
// Cada entrada contém: título do trecho, seção no manual e texto, mas poderia ser mais simples, sem a seção, por exemplo
const textosDoManualDemoV1 = [
  ["acesso", "1.1 — Recuperação de acesso", "Para recuperar o acesso quando esquecer sua credencial, selecione Esqueci minha senha na tela inicial. Um link de redefinição será enviado ao endereço eletrônico cadastrado."],
  ["sessao", "1.2 — Duração da sessão", "Após trinta minutos sem atividade, a sessão é encerrada. Entre novamente para continuar o trabalho."],
  ["exportacao", "2.1 — Exportação de relatórios", "Para baixar os registros, abra Relatórios, selecione o período e clique em Exportar CSV."],
  ["convite", "3.1 — Convites para a equipe", "Para adicionar um integrante à equipe, abra Configurações, escolha Membros e envie um convite para o endereço eletrônico dele."],
  ["permissoes", "3.2 — Controle de permissões", "Somente administradores podem alterar as permissões dos integrantes. A alteração fica disponível no próximo acesso."],
  ["anexos", "4.1 — Limites de anexos", "Cada chamado aceita anexos de até dez megabytes. Arquivos maiores devem ser divididos antes do envio."],
  ["notificacoes", "4.2 — Avisos de chamados", "Os avisos de novos chamados podem ser ativados em Preferências, na opção Notificações do navegador."],
  ["arquivamento", "4.3 — Arquivamento de chamados", "Chamados concluídos podem ser arquivados. O arquivamento preserva o histórico e permite consultas posteriores."],
  ["idioma", "5.1 — Preferências de idioma", "O idioma da interface pode ser alterado em Perfil. A preferência é individual e não modifica a configuração dos colegas."],
  ["integracao", "6.1 — Credenciais de integração", "Quando uma integração deixar de sincronizar, confira a validade do token e gere uma nova credencial em Configurações de integrações."]
];

// A mesma base de conhecimento pode ter varios documentos,

// Transformamos o array de textos em documentos do mongo
const documentos = textosDoManualDemoV1.map(([titulo, secao, conteudo]) => ({
  _id: `${bcId}:${titulo}`, // id único do mongo, poderia omitir para ser gerado automagicamente, mas adicionei o id da base de conhecimento
  bcId,
  documentoId: "manual-demo-v1",
  titulo,
  secao,
  conteudo,
  fonte: "Manual fictício do Produto Demo",
  versao: "1"
}));

// Escrevemos em lote
demoDb.chunks.bulkWrite(
  documentos.map((documento) => ({
    replaceOne: {
      filter: { _id: documento._id },
      replacement: documento,
      upsert: true // se não tiver, insere
    }
  }))
);

print(`Trechos da base: ${demoDb.chunks.countDocuments({ bcId })}`);