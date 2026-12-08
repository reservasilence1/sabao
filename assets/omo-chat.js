(function () {
  const sheet = document.getElementById("chat-sheet");
  const log = document.getElementById("omo-chat-log");
  const chips = document.getElementById("omo-chat-chips");
  const form = document.getElementById("omo-chat-form");
  const input = document.getElementById("omo-chat-input");
  if (!sheet || !log || !chips || !form || !input) return;

  const MENUS = {
    root: {
      options: [
        { label: "O galão e os kits", menu: "kit" },
        { label: "Entrega e frete", menu: "delivery" },
        { label: "Pagamento", menu: "payment" },
        { label: "Rastreio do pedido", menu: "tracking" },
        { label: "Segurança e garantia", menu: "security" },
      ],
    },
    kit: {
      intro: "Claro. O que você quer saber sobre o OMO Lavanderia?",
      options: [
        { label: "O que vem em cada kit?" },
        { label: "Qual kit compensa mais?" },
        { label: "Posso comprar só 1 galão?" },
        { label: "← Voltar ao menu", menu: "root" },
      ],
    },
    delivery: {
      intro: "Posso ajudar com entrega e frete. Escolha uma opção:",
      options: [
        { label: "Quanto tempo leva para chegar?" },
        { label: "Quanto custa o frete?" },
        { label: "Quais opções de entrega existem?" },
        { label: "← Voltar ao menu", menu: "root" },
      ],
    },
    payment: {
      intro: "Tudo bem. O que você quer saber sobre o pagamento?",
      options: [
        { label: "Como recebo o QR Code?" },
        { label: "Onde fica o código Copia e Cola?" },
        { label: "O PIX expirou ou deu erro" },
        { label: "Meu pagamento já foi confirmado?" },
        { label: "← Voltar ao menu", menu: "root" },
      ],
    },
    tracking: {
      intro: "Posso explicar o acompanhamento do pedido. Escolha uma opção:",
      options: [
        { label: "Quando recebo o rastreio?" },
        { label: "Como acompanho meu pedido?" },
        { label: "Não recebi meu rastreio" },
        { label: "← Voltar ao menu", menu: "root" },
      ],
    },
    security: {
      intro: "Claro. Escolha o assunto que quer entender melhor:",
      options: [
        { label: "É seguro comprar?" },
        { label: "Qual é a garantia?" },
        { label: "Como funciona troca ou devolução?" },
        { label: "← Voltar ao menu", menu: "root" },
      ],
    },
  };

  const REPLIES = {
    "O que vem em cada kit?": "São galões de OMO Lavanderia de 7 litros.\n\n• 1 galão de 7 litros — R$ 39,90\n• Pague 2, leve 3 — R$ 79,80\n• 5 galões de 7 litros — R$ 129,90\n\nO selo Mais vendido fica no Pague 2, leve 3.",
    "Qual kit compensa mais?": "O kit em destaque é o Pague 2, leve 3: 3 galões por R$ 79,80, o preço de 2. O kit de 5 galões fica R$ 129,90.",
    "Posso comprar só 1 galão?": "Sim. Na hora de comprar, escolha 1 galão de 7 litros por R$ 39,90. Também dá para levar o Pague 2, leve 3 ou o kit de 5 galões.",
    "Quanto tempo leva para chegar?": "No checkout você escolhe:\n\n• Frete Grátis — entrega em 10 a 12 dias\n• JADLOG — 2 a 5 dias corridos\n• SEDEX 12 — de 12h a 24h",
    "Quanto custa o frete?": "A opção padrão é Frete Grátis. Se quiser mais rápido, a JADLOG custa R$ 15,90 e o SEDEX 12 custa R$ 29,90. O valor entra no total antes de gerar o PIX.",
    "Quais opções de entrega existem?": "São três: Frete Grátis (10 a 12 dias), JADLOG (2 a 5 dias corridos, R$ 15,90) e SEDEX 12 (12h a 24h, R$ 29,90).",
    "Como recebo o QR Code?": "Depois de preencher a identificação e o endereço, toque em IR PARA O PAGAMENTO. O QR Code aparece na etapa Pagamento, na mesma tela.",
    "Onde fica o código Copia e Cola?": "Na etapa Pagamento, abaixo do valor total. Toque em COPIAR CÓDIGO PIX e cole no aplicativo do seu banco.",
    "O PIX expirou ou deu erro": "O código fica disponível por 10 minutos. Se expirar ou der erro, volte para a etapa de pagamento e gere um novo QR Code.",
    "Meu pagamento já foi confirmado?": "A tela acompanha a confirmação do banco. Em geral isso leva cerca de 1 minuto depois que o PIX é pago.",
    "Quando recebo o rastreio?": "O código de rastreio é enviado para o e-mail informado na identificação, depois que o pedido é despachado. Confira também a caixa de spam.",
    "Como acompanho meu pedido?": "Use o código de rastreio que chega no e-mail do pedido. O envio começa depois que o PIX é confirmado.",
    "Não recebi meu rastreio": "Confira o spam e o e-mail digitado no checkout. O rastreio só sai depois da confirmação do PIX e do despacho. Se o pagamento ainda estiver pendente, o pedido ainda não foi enviado.",
    "É seguro comprar?": "O pagamento é por PIX. Os dados informados são usados para gerar o pedido, a nota e a entrega.",
    "Qual é a garantia?": "A compra tem devolução gratuita em 30 dias. Se o pedido não for despachado em até 7 dias úteis, ele é cancelado e o valor é reembolsado.",
    "Como funciona troca ou devolução?": "Você pode solicitar a devolução em até 30 dias. O reembolso, quando aprovado, segue em até 7 dias úteis. Se o pedido não for enviado no prazo, o cancelamento e o estorno são feitos automaticamente.",
  };

  let started = false;
  let busy = false;

  function pin() {
    log.scrollTop = log.scrollHeight;
  }

  function add(role, text) {
    const message = document.createElement("div");
    message.className = "m " + (role === "user" ? "u" : "a");
    message.textContent = text;
    log.appendChild(message);
    pin();
  }

  function renderChips(menuId) {
    const menu = MENUS[menuId || "root"];
    chips.replaceChildren();
    menu.options.forEach((option) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = option.label;
      chip.addEventListener("click", () => {
        if (option.menu) {
          if (option.menu === "root") add("assistant", "Sem problema. Escolha um assunto:");
          else {
            add("user", option.label);
            add("assistant", MENUS[option.menu].intro);
          }
          renderChips(option.menu);
          return;
        }
        answer(option.label, menuId || "root");
      });
      chips.appendChild(chip);
    });
    pin();
  }

  function replyFor(text) {
    if (REPLIES[text]) return REPLIES[text];
    const q = text.toLowerCase();
    if (/frete|entrega|prazo|jadlog|sedex|correio/.test(q)) return REPLIES["Quanto tempo leva para chegar?"];
    if (/pix|qr|pagar|pagamento|copia/.test(q)) return REPLIES["Como recebo o QR Code?"];
    if (/kit|gal[aã]o|dosador|litro|pre[cç]o/.test(q)) return REPLIES["O que vem em cada kit?"];
    if (/garantia|devolu|troca|reembolso/.test(q)) return REPLIES["Qual é a garantia?"];
    if (/rastreio|rastrear|pedido|c[oó]digo/.test(q)) return REPLIES["Quando recebo o rastreio?"];
    return "Posso ajudar com o galão OMO, os kits, a entrega, o PIX e a garantia. Escolha um assunto abaixo ou escreva de outro jeito.";
  }

  function answer(text, returnMenu) {
    if (busy || !text) return;
    busy = true;
    chips.replaceChildren();
    add("user", text);
    input.value = "";
    const typing = document.createElement("div");
    typing.className = "typing";
    typing.textContent = "digitando...";
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;
    window.setTimeout(() => {
      typing.remove();
      busy = false;
      add("assistant", replyFor(text));
      renderChips(returnMenu || "root");
    }, 420);
  }

  function greet() {
    if (started) return;
    started = true;
    add("assistant", "Oi! Sou do atendimento da MixMor. A MixMor é a loja que está com a promoção do OMO de 7 litros. Posso tirar suas dúvidas sobre o galão, os kits, a entrega, o pagamento e a garantia. Como posso ajudar?");
    renderChips("root");
  }

  new MutationObserver(() => {
    if (!sheet.hidden) greet();
  }).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });

  if (!sheet.hidden) greet();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    answer(input.value.trim(), "root");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !sheet.hidden) sheet.hidden = true;
  });
})();
