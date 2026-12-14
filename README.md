# Blog Arrow Shot

Blog de notícias do mercado de limpeza, no endereço blog.marketingparalimpeza.com.br.

**É automático.** Segunda, quarta e sexta, às 7h, um agente do Claude Code:

1. pesquisa as notícias da semana
2. escreve 1 post
3. escolhe uma foto do banco
4. publica

O GitHub Pages põe o post no ar em ~1 min. As regras do agente estão no `AGENTE.md`.

- `posts/` guarda um `.md` por post. Para tirar um post do ar, apague o arquivo.
- `fotos.json` e `static/img/fotos/` são o banco de fotos (Pexels, uso livre).
- `node build.js` gera o site em `dist/`.
