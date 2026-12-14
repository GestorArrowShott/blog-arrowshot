# Blog Arrow Shot

Blog de notícias do mercado de limpeza, no endereço blog.marketingparalimpeza.com.br.

- `posts/` guarda um arquivo `.md` por post, no formato descrito em `AGENTE.md`.
- `static/` guarda o CSS e as imagens.
- `build.js` gera o site em `dist/` (sem dependências). Para testar: `node build.js`. Para ver como prévia: `PREVIA=1 node build.js`.
- A Vercel roda o build sozinha a cada push.

## Como os posts chegam
Um agente agendado do Claude Code roda segunda, quarta e sexta e segue as regras do `AGENTE.md`. A cada rodada ele:

1. pesquisa as notícias da semana
2. escreve 1 post
3. abre um **pull request**

Na página do PR aparece o link da prévia da Vercel.

- **Aprovar:** clique em *Merge pull request*. O post entra no ar em ~30 s.
- **Descartar:** clique em *Close pull request*.
- **Corrigir:** edite o arquivo no próprio PR antes do merge, ou peça a correção ao Claude.

O agente nunca publica direto na `main`.
