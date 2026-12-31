# Política de privacidade / Privacy Policy — Dev Skills

**Responsável / Maintainer:** Eliangela Menezes Palharini Paes ([@eliangelap](https://github.com/eliangelap))

## Português (Brasil)

O Dev Skills 1.0.8 distribui somente skills. A partir da versão 1.1.0, inclui também um servidor MCP gratuito e somente de leitura. Não exige cadastro, não cobra pagamentos e não mantém banco de dados de usuários.

O MCP recebe os parâmetros necessários à operação: identificadores públicos e versões de pacotes npm ou Maven; proprietário, nome e número de PR de repositórios públicos do GitHub; título e número fictícios de issue ou mensagem fictícia de commit. Os identificadores públicos de pacotes são enviados ao npm ou Maven Central e ao OSV; os identificadores públicos de PR são enviados à API do GitHub. Validações de nomes de branches e commits são processadas pelo próprio servidor, sem chamadas externas. Não encaminhe código-fonte proprietário, dados pessoais, credenciais ou identificadores de repositórios privados.

O servidor processa os parâmetros e resultados em memória para responder à solicitação. O código não mantém banco de dados, histórico persistente de consultas, perfis ou telemetria de produto. Limites de uso são controlados por contadores globais temporários em memória, sem identificação individual. Os dados da solicitação são processados durante sua execução e não são retidos pela aplicação após a resposta. Na configuração de hospedagem verificada em 30/12/2026, os logs HTTP de acesso do proxy Traefik, as análises de tráfego do Coolify e o encaminhamento de logs do aplicativo estão desativados. Assim, não há retenção de histórico de acesso nessas camadas. A infraestrutura HTTPS ainda processa os metadados necessários à conexão e pode gerar registros técnicos de operação e segurança; registros de provedores externos seguem suas próprias práticas de tratamento e retenção. O Dev Skills não controla os registros mantidos por esses terceiros.

Ao usar as skills, o ChatGPT, o Codex e as ferramentas que você autorizar podem processar prompts, arquivos, código e outros dados necessários à tarefa, conforme as respectivas permissões, configurações e políticas. Suas ações podem usar serviços de terceiros, como GitHub e GitLab, quando solicitadas por você. Revise permissões e confirme ações com efeitos externos; não envie informações confidenciais sem autorização.

O suporte é prestado pelo [GitHub Issues](https://github.com/eliangelap/dev-skills/issues). As issues e os comentários são públicos. O nome de usuário e o conteúdo que você publicar podem ser vistos por terceiros e usados pela mantenedora para responder, investigar problemas e melhorar o projeto. Não publique tokens, senhas, dados pessoais, código proprietário ou logs não sanitizados. O GitHub armazena o histórico de contribuições conforme suas próprias políticas; o Dev Skills não mantém uma base separada desses dados.

Para correção ou remoção de conteúdo de suporte, utilize os recursos da sua conta no GitHub ou solicite orientação em uma issue sem expor dados pessoais. Para solicitar acesso, correção, exclusão ou esclarecimentos sobre dados tratados pelo Dev Skills, entre em contato em caráter privado pelo e-mail [eliangela@gmail.com](mailto:eliangela@gmail.com). As informações enviadas por e-mail serão utilizadas para atender à solicitação e mantidas pelo tempo necessário à sua resolução e ao cumprimento de obrigações aplicáveis. Não envie credenciais ou código confidencial. Para questões sobre dados tratados por outras plataformas, consulte as respectivas políticas e canais:

- [Política de privacidade da OpenAI](https://openai.com/policies/privacy-policy/)
- [Política de privacidade do GitHub](https://docs.github.com/pt/site-policy/privacy-policies/github-general-privacy-statement)
- [Política de privacidade do GitLab](https://about.gitlab.com/privacy/)

## English

Dev Skills 1.0.8 distributes skills only. Version 1.1.0 and later also include a free read-only MCP server. It requires no user registration, charges no payments, and has no user database.

The MCP server receives parameters necessary for each operation: public npm or Maven package identifiers and versions; public GitHub repository owner, name and PR number; or fictitious issue titles, numbers or commit messages. Public package identifiers are sent to npm or Maven Central and OSV; public PR identifiers are sent to the GitHub API. Branch and commit validation is processed by the server without external requests. Do not send proprietary source code, personal data, credentials or private repository identifiers.

The server processes arguments and results in memory to respond to requests. Its code does not maintain a database, persistent query history, user profiles or product telemetry. Usage limits use temporary global in-memory counters without individual identification. Request data is processed while handling the request and is not retained by the application after the response. In the hosting configuration verified on December 30, 2026, Traefik HTTP access logs, Coolify traffic analytics and application log forwarding are disabled. Therefore, access history is not retained in these layers. HTTPS infrastructure still processes connection metadata necessary for communication and may generate technical operational and security records; logs kept by external providers follow their own processing and retention practices. Dev Skills does not control those third-party records.

When you use the skills, ChatGPT, Codex, and the tools you authorize may process prompts, files, code, and other data needed for your task, subject to their respective permissions, settings, and policies. Your requested actions may use third-party services such as GitHub and GitLab. Review permissions and confirm external actions; do not submit confidential information without authorization.

Support is available through [GitHub Issues](https://github.com/eliangelap/dev-skills/issues). Issues and comments are public. Your username and posted content may be seen by others and used by the maintainer to respond, investigate problems, and improve the project. Do not post tokens, passwords, personal information, proprietary code, or unsanitized logs. GitHub stores contribution history under its own policies; Dev Skills does not maintain a separate database of this information.

To correct or remove support content, use the controls in your GitHub account or ask for guidance in an issue without disclosing personal data. For access, correction, deletion or questions about data processed by Dev Skills, contact the maintainer privately at [eliangela@gmail.com](mailto:eliangela@gmail.com). Information sent by email will be used to handle the request and retained as necessary to resolve it and comply with applicable obligations. Do not send credentials or confidential code. For data processed by other platforms, refer to their own policies and contact channels:

- [OpenAI privacy policy](https://openai.com/policies/privacy-policy/)
- [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)
- [GitLab privacy statement](https://about.gitlab.com/privacy/)
