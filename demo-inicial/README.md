# REPASSA — demonstração inicial de busca semântica

Esta demonstração valida MongoDB local, MongoDB Search (`mongot`) e Automated Embedding (`autoEmbed`) com o modelo `voyage-4`. Carregamos dez trechos fictícios e consultamos os três mais próximos de uma pergunta escrita com outras palavras, exibindo fonte, seção e pontuação.

## 1. Pré-requisitos e instalação

Execute os comandos deste guia **na raiz do repositório**, onde estão `compose.yaml` e `Taskfile.yaml`, e não dentro de `demo-inicial/`.

Você precisa de Docker Engine com o serviço em execução, Docker Compose v2 e Task. Para instalar em uma nova máquina, siga os guias oficiais:

- [Docker Engine no Ubuntu](https://docs.docker.com/engine/install/ubuntu/): configure o repositório oficial antes de instalar os pacotes `docker-ce`, `docker-ce-cli`, `containerd.io`, `docker-buildx-plugin` e `docker-compose-plugin`.
- [Instalação do Task](https://taskfile.dev/docs/installation): escolha o método para seu sistema. Não é necessário instalar Go para usar o binário do Task.
- [Instalação do mongosh](https://www.mongodb.com/docs/mongodb-shell/install/): opcional na máquina, pois as tarefas usam o shell incluído no contêiner.

Verifique:

```bash
docker --version
docker compose version
docker info --format '{{.ServerVersion}}'
task --version
```
A porta local 27017 deve estar disponível. Verifique também o espaço na partição que armazena os volumes Docker; veja o diagnóstico de disco abaixo.

## 2. Banco local e chave do Voyage

O banco roda no seu computador. Apesar do nome `mongodb-atlas-local`, a imagem não cria um cluster na nuvem. Ela reúne `mongod` e `mongot` em um ambiente local de desenvolvimento.

Os textos indexados e as perguntas são enviados à API do Voyage para gerar embeddings. Portanto, a geração dos vetores depende de internet e pode consumir créditos/tokens do serviço. Use dados fictícios nesta demonstração.

Para criar uma chave pelo Atlas:

1. Entre na sua conta e selecione um projeto.
2. Abra **AI Model APIs**.
3. Selecione **Create model API key**, dê um nome e crie a chave.
4. Guarde a chave no `.env` local, sem adicioná-la ao Git.

Para uma chave Atlas sem restrição de região/provedor, o endpoint é `https://ai.mongodb.com/v1/embeddings`. Chaves com escopo regional ou de provedor exigem o endpoint correspondente. Uma chave criada diretamente no Voyage AI usa `https://api.voyageai.com/v1/embeddings`.

O meu cluster de banco no Atlas estava pausado, mas isso não foi um problema: ele não hospeda esta demo. O acesso à API de modelos é separado desse cluster.

Referências: [criação da chave](https://www.mongodb.com/docs/voyageai/quickstart/) e [endpoints da API](https://www.mongodb.com/docs/voyageai/api-and-clients/).

## 3. Arquivos de configuração

O repositório já inclui `compose.yaml` e `Taskfile.yaml`. Não é necessário recriá-los para testar. A configuração do Compose é:

```yaml
services:
  mongodb:
    image: mongodb/mongodb-atlas-local:preview
    hostname: mongodb
    environment:
      MONGODB_INITDB_ROOT_USERNAME: repassa
      MONGODB_INITDB_ROOT_PASSWORD: ${MONGODB_ROOT_PASSWORD:?Defina MONGODB_ROOT_PASSWORD}
      VOYAGE_API_KEY: ${VOYAGE_API_KEY:?Defina VOYAGE_API_KEY}
      EMBEDDING_PROVIDER_ENDPOINT: ${VOYAGE_EMBEDDING_PROVIDER_ENDPOINT:-https://ai.mongodb.com/v1/embeddings}
    ports:
      - "127.0.0.1:27017:27017"
    volumes:
      - db:/data/db
      - configdb:/data/configdb
      - mongot:/data/mongot

volumes:
  db:
  configdb:
  mongot:
```

Os volumes preservam dados e índices entre reinícios. A porta fica exposta apenas na interface local. A variável do `.env` chamada `VOYAGE_EMBEDDING_PROVIDER_ENDPOINT` é mapeada para `EMBEDDING_PROVIDER_ENDPOINT`, nome recebido pela imagem.

A tag `preview` é móvel: outra máquina pode baixar uma versão diferente. Para uma reprodução rigorosa, fixe a imagem pelo digest da versão validada. Consulte a [documentação da imagem](https://hub.docker.com/r/mongodb/mongodb-atlas-local) antes de atualizar; não reutilize volumes de uma versão mais nova em uma versão antiga sem verificar compatibilidade.

Crie um arquivo `.env` **na raiz**, preenchendo seus próprios valores:

```dotenv
MONGODB_ROOT_PASSWORD=SUBSTITUA_POR_UMA_SENHA_LOCAL
VOYAGE_API_KEY=SUBSTITUA_PELA_SUA_CHAVE
VOYAGE_EMBEDDING_PROVIDER_ENDPOINT=https://ai.mongodb.com/v1/embeddings
```

A senha local é escolhida por você e cria o usuário `repassa` na primeira inicialização. Ela não é a senha da conta Atlas. Alterar essa variável depois não altera automaticamente a senha de um banco já criado.


## 4. Executar a demonstração

```bash
task --list
task up
task status
```

O primeiro `up` baixa a imagem e inicializa o banco. Aguarde `task status` mostrar **healthy**; repita a consulta de status se necessário.

Carregue os dados e solicite a criação do índice:

```bash
task seed
task index
```

O `seed` deve informar `Trechos da base: 10`. Ele usa identificadores fixos e upsert, permitindo nova execução sem duplicar os trechos da demo.

O `index` cria `chunks_autoembed`, com `autoEmbed` no campo `text`, modelo `voyage-4` e campo `kbId` como filtro. Se o índice já existe, apenas consulta seu estado; não atualiza uma definição existente.

A construção é assíncrona. Repita `task index` até obter:

```text
status: 'READY'
queryable: true
numDocs: 10
```

Então execute:

```bash
task demo
```

A pergunta é:

> Não lembro o segredo que uso para entrar. Como posso trocar?

Ela deve recuperar o trecho `acesso`, que explica a recuperação de senha, sem depender de repetir as palavras principais do manual. A consulta aplica `kbId: "produto-demo"` antes de selecionar os três vizinhos mais próximos.

Na execução inicial validada, os resultados foram `acesso` (aproximadamente 0,791), `permissoes` (0,722) e `idioma` (0,696). Esses valores são um registro observado, não uma saída fixa garantida. A pontuação não representa probabilidade de acerto: o top 3 pode incluir trechos pouco relevantes. O teste confirma recuperação semântica, não qualidade de uma resposta gerada por LLM.

## 5. Comandos Task e autenticação

| Comando | Efeito |
| --- | --- |
| `task up` | Inicia os serviços em segundo plano. |
| `task status` | Mostra o estado dos serviços. |
| `task logs` | Acompanha os últimos logs; saia com Ctrl+C. |
| `task seed` | Insere ou atualiza os dez trechos fictícios. |
| `task index` | Cria o índice se ausente ou mostra seu estado. |
| `task demo` | Exibe a pergunta e os três resultados com referências. |
| `task down` | Remove contêineres e rede, preservando os volumes. |
| `task reset` | Pede confirmação e remove contêineres, rede e volumes do projeto. |

A tarefa interna `mongo-script` envia o script ao `mongosh` dentro do contêiner. Ela autentica com `MONGODB_INITDB_ROOT_USERNAME` e `MONGODB_INITDB_ROOT_PASSWORD`, já presentes no ambiente do serviço. Assim, a senha não precisa ser digitada em cada execução nem aparece nos argumentos do comando. Ela continua sendo um segredo disponível no ambiente do contêiner para quem tem acesso administrativo ao Docker.

## 6. Problema que tive na criação do índice de vector search:

### Índice permaneceu em PENDING

Rodei:

```bash
task index
docker compose logs --no-color mongodb 2>&1 \
  | grep -Ei '"svc":"MONGOT"|error|exception|warn|fatal' \
  | grep -vi 'heartbeat' \
  | tail -n 120
```

Eu tinha cerca de 40GB livres no disco (de 500GB), porém os logs apontaram que o `mongot` registrou `Disk usage exceeded pause threshold, pausing replication on initialization`, com limite de pausa de 90% e retomada de 85%. 

Mesmo com dezenas de GB livres, o percentual impediu o progresso de criação do índice!

No meu caso, eu simplesmente liberei espaço, mas acredito que poderia ter utilizado alguma
config do `mongot`: https://www.mongodb.com/pt-br/docs/search/self-managed/current/configuration/reference/ 

Não quis me alongar muito nesse teste de config pois tive dúvidas sobre como passar essa config para a imagem integrada.

Conferi o disco usado pelos volumes:

```bash
df -h /
docker compose exec mongodb df -h /data/db /data/mongot
docker system df
```

Também limpei recursos não utilizados no Docker, com o comando

```bash
docker system prune -f
```
(lembrando que isso deleta todos os containers parados, redes, imagens sem tag e caches de build - se tiver algo a ser preservado, cuidado!)

Após liberar espaço até 80% de ocupação e reiniciar o serviço, o índice ficou `READY` com dez documentos, instantaneamente:

```bash
docker compose restart mongodb
task status
task index
```

### Conexão manual opcional

Se tiver `mongosh` instalado na máquina:

```bash
mongosh "mongodb://127.0.0.1:27017/admin?directConnection=true" --username repassa --password
```

Digite a senha local quando solicitado. Dentro do shell:

```javascript
db.runCommand({ ping: 1 })
db.getSiblingDB("repassa").chunks.aggregate([
  { $listSearchIndexes: { name: "chunks_autoembed" } }
]).toArray()
```

O ping deve retornar `ok: 1`. Use `exit` para sair. `getIndexes()` lista índices convencionais; para este índice de busca use `$listSearchIndexes` ou `getSearchIndexes()`.

## Arquivos da demo

```text
compose.yaml                         # MongoDB local, credenciais e volumes
Taskfile.yaml                        # Comandos de infraestrutura e execução
.env                                 # Credenciais locais, ignorado pelo Git
demo-inicial/
  README.md                          # Este guia
  seed-demo.js                       # Dez trechos fictícios
  create-demo-index.js                # Índice autoEmbed e consulta de estado
  query-demo.js                       # Pergunta por paráfrase e top 3
```