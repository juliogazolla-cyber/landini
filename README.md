# Lídia, SDR com IA para revendas Landini (demo StartMed-IA)

Demonstração de uma SDR com IA que conversa como no WhatsApp, qualifica o lead e monta o cartão para o vendedor.
Não é uma página oficial da Landini.

## Publicar na Vercel

1. Na Vercel, Add New > Project e importe este repositório.
2. Em Environment Variables, crie `ANTHROPIC_API_KEY` com a sua chave da API da Anthropic.
3. Deploy.

A chave fica só no servidor (`api/chat.js`). A página nunca vê a chave.
Se a API falhar, a Lídia continua com o roteiro fixo de qualificação.

## Arquivos

- `index.html`: conversa e CRM.
- `api/chat.js`: chama a Claude (claude-opus-5-5, esforço baixo) com as instruções da Lídia.
- `api/_prompt.js`: instruções da Lídia, geradas a partir da página.
