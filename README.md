# Dev Skills MCP — servidor de qualidade de software

Servidor MCP independente para complementar o projeto Dev Skills. O objetivo é complementar instruções de desenvolvimento com resultados determinísticos e fontes públicas. Não há autenticação de usuários, estado persistente, execução de código de usuários, credenciais de terceiros ou chamadas a modelos de IA.

## Ferramentas

| Tool | Uso |
| --- | --- |
| `check_dependency` | Confere existência de versões exatas em npm ou Maven Central e consulta correspondência de avisos OSV; compara versão instalada e candidata. |
| `validate_branch_name` | Sugere nome ASCII de branch a partir de issue fictícia e valida prefixo de bug ou melhoria. Não cria branches. |
| `validate_commit_message` | Valida a forma de Conventional Commits e apresenta recomendações. Não cria commits. |
| `check_pr_status` | Consulta metadados e checks de PR em repositório público do GitHub, distinguindo head de merge sintético e apresentando contagens de revisões. Não lê diff, conteúdo privado ou logs nem determina autorização para merge. |

Resultados incompletos, consultas que falham e limites dos provedores nunca significam aprovação ou ausência de riscos. Não há análise transitiva nem garantia de compatibilidade. Consultas de PR não substituem regras de proteção ou revisão de threads. Limites da API pública do GitHub podem restringir a disponibilidade.

## Arquitetura

Node.js 24.22.1, TypeScript strict, SDK MCP oficial e HTTP Streamable stateless. Funções de aplicação dependem de contratos de gateway; adaptadores HTTP usam apenas origens HTTPS permitidas (npm, Maven Central, OSV e GitHub). Redirects proibidos; há timeouts, limites de tamanho/paginação, concorrência e requisições globais. O servidor não registra argumentos ou respostas. O proxy/host pode registrar metadados de rede; validar a configuração de logs e retenção antes de publicar.

## Executar e testar

```sh
npm ci --ignore-scripts
npm run check-types
npm test
npm run build
npm start
```

A porta padrão é 3000; endpoint `POST /mcp`. Health check: `GET /health`. Os testes unitários usam dados fictícios e cobrem falhas e limites de provedores. O teste HTTP usa loopback e não envia dados para serviços externos.

## Coolify

Implantar a raiz deste repositório como contexto do Dockerfile. Usar uma origem HTTPS separada, apontada ao contêiner na porta 3000. Configurar limites no proxy, sem registrar corpos de requisições, tokens ou parâmetros da ferramenta. Limitar o acesso de build ao repositório necessário. Configurar:

- `PORT`: 3000.
- `REQUESTS_PER_MINUTE`: 90, limite global por processo (ajustar após teste de carga).
- `ALLOWED_ORIGINS`: origens HTTPS explicitamente autorizadas, separadas por vírgula, se houver clientes browser; requisições de servidor sem Origin são permitidas.
- `OPENAI_DOMAIN_CHALLENGE`: valor fornecido pelo portal depois de iniciar a verificação. Não versionar; o endpoint `/.well-known/openai-apps-challenge` retorna o valor exato somente quando configurado. Ele é publicamente verificável.

Nenhuma configuração de infraestrutura ou deploy é realizada pelo repositório. Reavaliar a necessidade de autenticação OAuth antes de adicionar ferramentas que usem dados ou preferências individuais.

## Conexão e submissão

O servidor pode complementar um plugin Dev Skills após a implantação HTTPS e a revisão das políticas de privacidade. O manifesto Codex deve referenciar `.mcp.json` com um servidor HTTPS público que ofereça as ferramentas acima; a configuração de autenticação da submissão deve indicar modo anônimo apenas enquanto todas as ferramentas forem públicas e somente leitura.

Não incluir configurações privadas de deploy, chaves ou tokens. Rever as informações de privacidade conforme o ambiente real e os provedores que recebem identificadores públicos, registrar testes com MCP Inspector e ChatGPT/Codex e preparar cinco casos positivos, três negativos e um vídeo real de demonstração. Não declarar conformidade ou disponibilidade antes do teste real. A aprovação da loja é independente.

Veja: [MCP server](https://developers.openai.com/plugins/build/mcp-server), [submissão](https://developers.openai.com/plugins/deploy/submission), [diretrizes](https://developers.openai.com/plugins/plugin-guidelines).
