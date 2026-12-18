# Seu Site Pronto

Sites institucionais das ganhadoras da Black Infinita (Túlio Cotta). Um modelo único, personalizado por profissional a partir de um arquivo de dados.

## Como está organizado

```
modelo/estilo.css          visual do site (vale para todas)
modelo/fontes/             fontes embutidas (não dependem do Google)
clientes/<slug>/dados.json textos, cores e contatos de cada profissional
clientes/<slug>/imagens/   logo e fotos dela
gerar.mjs                  monta os sites
sites/<slug>/              site pronto de cada uma (é o que vai pro ar e o que se entrega)
```

## Criar o site de uma nova ganhadora

1. Copie a pasta `clientes/exemplo-marina-alves` e renomeie com o nome dela, sem acento e com hífen (ex.: `clientes/ana-souza`).
2. Coloque as fotos e a logo em `clientes/ana-souza/imagens/`.
3. Edite `dados.json` com as respostas do formulário (veja `FORMULARIO.md`). Nos campos de imagem, escreva só o nome do arquivo (ex.: `"foto": "retrato.jpg"`). Campo de imagem vazio vira uma imagem provisória. Para mostrar a foto dela no topo, use `"foto_no_topo": true`. A cor do botão principal fica em `cores.destaque` (padrão: verde).
4. Rode `node gerar.mjs ana-souza` (ou só `node gerar.mjs` para gerar todas).
5. Faça commit e push. A Vercel publica sozinha em `https://<projeto>.vercel.app/ana-souza`.

Seções sem conteúdo (serviços, etapas, resultados, depoimentos, dúvidas) somem do site e do menu automaticamente.

## Cor da marca

Só `cores.marca` é obrigatória: use a cor principal da logo dela, em hex (ex.: `#6e3b4e`). O tom mais escuro dos botões, o fundo suave das seções e a cor do texto dos botões são calculados a partir dela. Se quiser forçar o fundo suave, preencha `cores.fundo_suave`.

## Entregar para a profissional

A pasta `sites/<slug>/` é autocontida (HTML, CSS, fontes e imagens com caminhos relativos). Basta compactar essa pasta e enviar. Ela pode subir em Vercel, Netlify, Hostinger ou qualquer hospedagem de site estático.

## Vercel

O `vercel.json` já configura tudo: a Vercel roda `node gerar.mjs` e publica a pasta `sites/`. A raiz mostra uma lista interna dos sites (marcada para não aparecer no Google).

## Projetos na Vercel (time SEU FUNIL PRONTO)

Cada profissional tem um projeto próprio na Vercel, apontando para a pasta `sites/<slug>`. Todo push no `main` atualiza todos. Para uma nova ganhadora: gere o site, faça push e crie um projeto novo na Vercel com Root Directory `sites/<slug>`.
