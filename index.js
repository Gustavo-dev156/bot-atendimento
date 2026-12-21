// Chatbot simples para a WhatsApp Cloud API (Node.js 18 ou mais novo)
// Variáveis de ambiente: VERIFY_TOKEN, WHATSAPP_TOKEN, PHONE_NUMBER_ID
const http = require("http");

const { VERIFY_TOKEN, WHATSAPP_TOKEN, PHONE_NUMBER_ID, PORT = 3000 } = process.env;

const MENU = "Olá! Como posso ajudar?\n1 - Preços\n2 - Horários\n3 - Falar com atendente";

// Edite as respostas aqui
const RESPOSTAS = {
  "1": "Nossos preços: [escreva aqui]",
  "2": "Atendemos de [dia] a [dia], das [hora] às [hora].",
  "3": "Certo! Um atendente vai falar com você em breve.",
};

// Página exigida pela Meta para publicar o app. Revise se o bot passar a guardar dados.
const POLITICA = `Política de Privacidade - Bot de Atendimento (teste)

Este bot recebe o seu número de telefone e o texto da sua mensagem pelo WhatsApp, apenas para enviar uma resposta automática.

O bot não salva esses dados em banco de dados, não os vende e não os usa para publicidade. Registros técnicos de erro podem ficar temporariamente no serviço de hospedagem (Render). As mensagens também são tratadas pela Meta, conforme as políticas do WhatsApp.

Para dúvidas ou pedidos sobre os seus dados, escreva para: ${process.env.CONTATO_EMAIL || "[e-mail não informado]"}
`;

async function enviar(para, texto) {
  const r = await fetch(`https://graph.facebook.com/v25.0/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: para.replace(/^55(\d{2})([6-9]\d{7})$/, "55$19$2"),
      type: "text",
      text: { body: texto },
    }),
  });
    if (!r.ok) console.error("Erro ao enviar para", para.replace(/^55(\d{2})([6-9]\d{7})$/, "55$19$2"), r.status, await r.text());
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname === "/privacidade") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end(POLITICA);
      return;
    }

    if (url.pathname !== "/webhook") {
      res.writeHead(200).end("Bot no ar");
      return;
    }

    // Verificação feita pela Meta ao configurar o webhook
    if (req.method === "GET") {
      const ok =
        url.searchParams.get("hub.mode") === "subscribe" &&
        url.searchParams.get("hub.verify_token") === VERIFY_TOKEN;
      res.writeHead(ok ? 200 : 403).end(ok ? url.searchParams.get("hub.challenge") : "");
      return;
    }

    // Mensagens recebidas
    let corpo = "";
    req.setEncoding("utf8");
    req.on("data", (parte) => (corpo += parte));
    req.on("end", async () => {
      console.log("Chegou algo no webhook", corpo);
      res.writeHead(200).end();
      try {
        const msg = JSON.parse(corpo).entry?.[0]?.changes?.[0]?.value?.messages?.[0];
        if (!msg || msg.type !== "text") return;
        const texto = msg.text.body.trim();
        await enviar(msg.from, RESPOSTAS[texto] || MENU);
      } catch (e) {
        console.error(e);
      }
    });
  })
  .listen(PORT, () => console.log(`Rodando na porta ${PORT}`));
