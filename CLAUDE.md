# Portfólio do Rafael Garlant

Contexto para qualquer IA que for trabalhar nesta pasta. O conteúdo do site e o que ainda está em aberto ficam em `briefing.md`, a fonte da verdade. Leia os dois antes de mexer em qualquer coisa.

## Quem é

- **Rafael Garlant.** Gosta de programar e de entregar o que a pessoa precisa.
- **O que vende:** landing pages e sites sob medida, com animação e interação.
- **A ideia central, nas palavras dele:** um site mostra melhor a empresa e pode trazer cliente, e muita gente não sabe disso.
- **Instagram profissional:** @rafaelgarlant. Foi criado só para o portfólio.
- **Contato no site:** WhatsApp, Instagram e formulário, que envia por WhatsApp ou por e-mail (Web3Forms). O endereço de e-mail dele não aparece no site.
- **Domínio:** ainda não tem. Pensa em "garlant".
- **Foto:** não aparece no site. Quem quiser ver o Rafael, vê pelo Instagram e pelo WhatsApp.
- **Ferramenta:** constrói com o Claude Code. Isso não aparece no site.

## Como trabalhar com ele

- **Idioma:** português do Brasil. Direto, curto, sem aquecimento e sem elogio de enchimento.
- **Discordância:** se a ideia dele tiver falha, diga na primeira frase. Quando ele estiver errado: "Discordo porque..., o que eu faria no lugar..., o risco do seu caminho é...".
- **Confiança:** marque as afirmações principais com [Certo], [Provável] ou [Chute].
- **Termos técnicos:** traduza em uma frase.
- **Relatório:** conte o que mudou por tela ou seção, não por arquivo. Diga o que ficou sem testar.
- **Antes de dizer "pronto":** confira no navegador, com print no computador (1440 px) e no celular (390 px).
- **Resultado visível:** o antes e o depois precisam se distinguir em dois segundos.
- **Pedido vago de design** ("está padronizado", "faça algo diferente"): ele quer mudança de verdade na forma, não ajuste de espaçamento.

## A oferta

- **Para quem:** profissionais liberais, negócios locais, cursos e mentorias, construtoras e imobiliárias.
- **O que entra:**
  - os textos da página;
  - domínio e hospedagem (ele paga e cobra junto);
  - o básico para o Google: título e descrição na busca, carregamento rápido e celular;
  - integrações: botão de WhatsApp, formulário que chega por e-mail e código que mede os anúncios do Instagram e do Google;
  - manutenção mensal.
- **Também faz:**
  - sites com mais páginas;
  - identidade visual (logo, cores e fontes), que é opcional e aumenta o prazo.
- **Não faz:** sistema completo, nem SEO como serviço (o trabalho contínuo de subir o site nas buscas). Nunca prometer posição no Google.
- **Preço:** só sob consulta. Nenhum valor no site.
- **Prazo:** de 7 a 15 dias, do primeiro contato até a página no ar.
- **Ajustes:** à vontade até aprovar o layout. Depois, só texto e imagem; mudança maior vira orçamento à parte.

## Regras do conteúdo

- **Nada inventado.** Sem número, prazo extra em dias, estatística, depoimento, preço, endereço ou avaliação que ele não tenha dado.
- **Depoimento:** só de quem recebeu o trabalho.
- **Páginas de exemplo:**
  - todos os negócios são fictícios, com nome conferido numa busca para não ser de ninguém;
  - aparecem sempre marcadas como exemplo, com a faixa "Página de exemplo · negócio fictício" e `noindex`.
- **Nada da SPBIM nem da Prescia** no portfólio. São do emprego dele.
- **A Z4U** aparece como "marca de roupa de rua", sem dizer que é dele.
- **Texto novo escrito pela IA** entra na lista de "textos para revisar" do `briefing.md`.
- **Vocabulário:** "mais gente chamando você no WhatsApp", não "conversão".

## Regras de design dele

- **Visual:** escuro e tecnológico.
  - Fundo `#0A0A0B`.
  - Destaque cromado: branco gelo `#E9EEF2` com degradê prateado.
  - Archivo larga nos títulos.
  - Granulação, brilho e luz em degradê.
- **Referências:** as páginas de produto da Apple que se montavam com a rolagem, e a página de lançamento do GPT-6 Astra, da OpenAI, pela interação.
- **Proibido:**
  - numeração decorativa (01, 02, contador "01 / 06");
  - barra colorida na borda esquerda para destacar;
  - emoji;
  - cara de WhatsApp: verde e balão igual ao dele.
- **Cor, raio e sombra novos** entram como token no `:root` de `site/css/estilo.css`.
- **Campos de formulário:** borda e foco de uma linha só, sem contorno afastado.
- **Retorno ao clicar:** pequeno, no próprio elemento, sem pop-up a cada ação.
- **Acessibilidade obrigatória:**
  - contraste AA;
  - teclado funcionando;
  - alvos de 44 px;
  - quem desligou a animação no aparelho vê tudo parado e legível;
  - sem JavaScript, o conteúdo continua visível.

## O site, por dentro

- **Tecnologia:** HTML, CSS e JS puros, sem build e sem dependência. Abre direto do disco (`site/index.html`).
- **Pastas e arquivos:**
  - `site/index.html`: a página inteira.
  - `site/css/estilo.css`: os estilos.
  - `site/js/config.js`: o objeto CONFIG com os contatos (WhatsApp, Instagram, Umami, Web3Forms). A 404 e a privacidade também usam.
  - `site/js/site.js`: o resto.
  - `site/exemplos/<pasta>/`: as páginas de exemplo, cada uma com identidade própria.
  - `site/img/`: as imagens.
  - `site/fontes/`: a Archivo, servida localmente.
  - `site/404.html` e `site/privacidade.html`: as páginas simples.
  - `robots.txt` e `sitemap.xml`: para o Google.
- **As seções da página, em ordem:**
  1. Abertura, com o globo de partículas: mensagens chegando ao ponto aceso, pontos que fogem do mouse e, presa na rolagem, o globo que vira página.
  2. A virada, com os pontos que saem do celular e pousam em cada palavra. Quando ela termina, nascem da última palavra os pontos que seguem a página até o fechamento (pousam no fim de título, no canto de cartão e na ponta de botão).
  3. Para quem: faixa que corre sozinha e painéis por tipo de negócio.
  4. Trabalhos: galeria que corre de lado com a página inteira descendo em cada janela.
  5. O que entra.
  6. Como funciona: passos presos na rolagem.
  7. Perguntas frequentes, em forma de conversa.
  8. Fechamento, com o formulário, a prévia da mensagem e os pontos que mandam mensagens ao botão do WhatsApp; os pontos que seguem a página pousam em volta dele.
- **Trabalho novo:** copiar um bloco `li.trabalho` inteiro. A trilha da galeria se monta sozinha.
- **Domínio provisório:** `SEU-DOMINIO.com.br`. Os lugares onde trocar estão listados no comentário do topo de `site/index.html`.
- **Desempenho**, porque o site precisa ser leve em celular fraco:
  - animação só com `transform` e `opacity`;
  - tudo que se mexe para fora da tela e com a aba escondida;
  - no toque, o globo desenha a até 60 quadros por segundo e desce para 30 e 20 pelo que mede no aparelho, não pelo número de núcleos ou memória, que o iPhone e o Chrome informam por baixo;
  - as fontes ficam no próprio site, sem Google Fonts;
  - não usar `preload` da fonte: foi testado e piorou o celular fraco.
- **Conferir sempre:** nenhum erro no console e nada passando da largura da tela em 390 px.

## Git

- **Repositório:** privado, `Rafael-Garlant/portfolio` no GitHub, a mesma conta da Z4U.
- **Ramos:** o trabalho vai no `dev`. A `main` só recebe por pull request, que ele mesmo junta no site. Nunca enviar direto para a `main`.
- **Mensagem de commit:** em português, dizendo o que mudou e por quê.

## Z4U

- **O que é:** a marca de roupa de rua do Rafael. Site no ar: z4uoutfit.com.br, feito por ele e mostrado em Trabalhos.
- **Linguagem:**
  - frases em inglês, de atitude ("Worldwide chaos", "See beyond the surface");
  - cada estampa tem uma tinta principal e uma cor de destaque;
  - frente com pouca coisa.
- **Carro-chefe:** a linha Thorns, uma rosa vermelha com "thorns are also part of the beauty". O espinho é o símbolo que se repete.
- **Projeto separado:** tem pasta e regras próprias. Aqui ela só entra como trabalho mostrado.

## HGM Design

- **O que é:** agência de design parceira da Z4U. Trabalha com design e pós-produção audiovisual.
- **No portfólio:** o site deles, hgmdesign.com.br, aparece em Trabalhos como "no ar", logo depois da Z4U. A agência liberou mostrar.
- **Ideia para depois:** um link "Site feito por Rafael Garlant" no rodapé da Z4U e da HGM ajudaria o portfólio a aparecer no Google.
