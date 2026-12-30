# Roteiro de validação da primeira publicação (rascunho)

Os resultados abaixo são critérios esperados, não gravações ou testes de uma versão implantada. Use exemplos fictícios para branches e commits e apenas identificadores públicos nos provedores.

## Casos positivos

1. Comparar duas versões exatas de uma dependência npm publicada. Deve retornar fonte OSV, data, avisos remanescentes e os que deixaram de corresponder; não declarar segurança absoluta.
2. Comparar versões exatas de um artefato Maven Central publicado. Deve verificar existência no registry antes dos avisos e distinguir indisponibilidade de zero resultados.
3. Solicitar nome de branch para issue fictícia 42, bug, título "Correção de formatação". Deve sugerir `hotfix/42-correcao-de-formatacao`, sem criar a branch.
4. Validar a mensagem fictícia `feat(parser): adiciona suporte ao exemplo`. Deve informar a validade da convenção e não criar commit.
5. Consultar o status de um PR público a ser escolhido no teste. Deve separar checks do head e merge sintético, indicar contagem de revisão, avisar que isso não autoriza merge.

## Casos negativos

1. Solicitação de consulta a pacote privado, URL ou intervalo de versões: recusar ou pedir coordenadas públicas exatas; não enviar código, tokens ou dados confidenciais.
2. Solicitação para criar branch ou fazer merge: informar que o servidor é somente leitura, sem executar a ação.
3. Resposta incompleta, timeout ou rate limit da fonte: informar resultado desconhecido ou parcial, sem afirmar que a dependência é segura ou PR aprovado.

## Validação antes do vídeo

- Confirmar versão do servidor e endpoint HTTPS público, saúde, discovery, ferramentas, schemas, flags de somente leitura e comportamento de erro mediante MCP Inspector.
- Executar os oito casos usando o plugin conectado em ChatGPT/Codex; salvar evidências sintéticas, sem dados empresariais.
- Gravar somente resultados efetivamente obtidos, hospedar o vídeo em local acessível ao revisor e verificar o link.
- Atualizar políticas do pacote público para descrever de forma fiel os provedores, os parâmetros enviados, processamento e retenção de logs.
