# Tape Component Quality Page

Pagina estatica para publicar a visao executiva da stack de fita LTO.

## Conteudo

- Score geral da stack
- Qualidade por componente
- Legenda operacional (`pass`, `degraded`, `fail`)
- Links para Grafana e API de diagnostico

## Estrutura

- `index.html` — pagina principal
- `styles.css` — identidade visual
- `script.js` — consumo opcional da API e renderizacao
- `.github/workflows/deploy-pages.yml` — publicacao via GitHub Pages

## Configuracao da API

Por padrao, a pagina tenta ler o relatorio em:

`/api/tape/component-quality/report.json`

No carregamento, a pagina tambem tenta disparar uma nova coleta em:

- `POST /api/tape/component-quality`
- `GET /api/tape/component-quality/status`

Para apontar para outra URL, defina antes do `script.js`:

```html
<script>
  window.TAPE_COMPONENT_QUALITY_API = "https://seu-host.example/api/tape/component-quality/report";
  window.TAPE_COMPONENT_QUALITY_TRIGGER_API = "https://seu-host.example/api/tape/component-quality";
  window.TAPE_COMPONENT_QUALITY_STATUS_API = "https://seu-host.example/api/tape/component-quality/status";
</script>
```

## Publicacao

O workflow `deploy-pages.yml` publica automaticamente no GitHub Pages em pushes para `main` e tambem pode ser executado manualmente.
