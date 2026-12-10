/* Troque aqui o número, o perfil e a mensagem. Todos os links do site são montados a partir disto, em todas as páginas. */
const CONFIG = {
  WHATSAPP: '5511933815863', // DDI + DDD + número, só dígitos. Ex.: 55 + 11 + número
  INSTAGRAM: 'rafaelgarlant',   // sem o @
  MENSAGEM: 'Oi, Rafael! Vim pelo seu site e quero uma página para o meu negócio.',
  UMAMI: '',                 // id do site no Umami (umami.is), para medir visitas e cliques; vazio, nada é medido
  WEB3FORMS: '18dd4977-e8c9-4ddb-b184-fbd2fdc1fdb1'              // chave do Web3Forms (web3forms.com), feita para ficar à vista; vazio, o formulário só abre o WhatsApp
};

/* ---------- Links e textos a partir do CONFIG ---------- */
// Fora do site.js para a 404 e a privacidade terem os mesmos links sem carregar o globo e as animações.
const linkWhats = (texto) => 'https://wa.me/' + CONFIG.WHATSAPP + '?text=' + encodeURIComponent(texto);
document.querySelectorAll('[data-link="whatsapp"]').forEach((a) => { a.href = linkWhats(CONFIG.MENSAGEM); });
document.querySelectorAll('[data-link="instagram"]').forEach((a) => { a.href = 'https://www.instagram.com/' + CONFIG.INSTAGRAM + '/'; });
document.querySelectorAll('[data-texto="instagram"]').forEach((el) => { el.textContent = '@' + CONFIG.INSTAGRAM; });
document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = new Date().getFullYear(); });
