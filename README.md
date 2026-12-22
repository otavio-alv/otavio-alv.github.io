# Portfólio | Otávio Alves

Site estático em HTML + Tailwind CSS v4. O `style.css` já vem compilado: basta abrir o `index.html`.

## Editar

```bash
npm install
npm run dev     # recompila o style.css a cada mudança
npm run build   # versão final minificada
```

- Textos e links: `index.html`
- Cores, fontes e estilos dos quadros: `src/input.css`
- Header e ondas animadas (velocidade, tamanho do ponto, escala): `script.js`
- Foto: substitua `assets/foto.webp`
- Imagens dos projetos: `assets/projetos/` (proporção 16:9)

## Publicar no GitHub Pages

1. Crie um repositório público chamado `otavio-alv.github.io`.
2. Envie os arquivos desta pasta para a raiz da branch `main`.
3. Em Settings > Pages, escolha "Deploy from a branch", `main`, `/ (root)`.
