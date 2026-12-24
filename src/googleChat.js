function euro(value) {
  return value == null ? "N/D" : new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
}

export function chartUrl(history, deal) {
  const points = history.slice(-30);
  const labels = points.map(p => new Date(p.timestamp).toLocaleDateString("it-IT"));
  const values = points.map(p => p.price);
  if (!values.length) {
    labels.push("Ora");
    values.push(deal.currentPrice);
  }

  const config = {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Prezzo (€)",
        data: values,
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245,158,11,0.15)",
        fill: true,
        tension: 0.25
      }]
    },
    options: {
      plugins: { legend: { display: true } },
      scales: { y: { beginAtZero: false, title: { display: true, text: "EUR" } } }
    }
  };
  return `https://quickchart.io/chart?width=900&height=420&format=png&backgroundColor=white&c=${encodeURIComponent(JSON.stringify(config))}`;
}

export async function sendGoogleChat(env, deal, history, verdict) {
  const webhook = env.GOOGLE_CHAT_WEBHOOK_URL;
  if (!webhook) {
    console.warn("GOOGLE_CHAT_WEBHOOK_URL non configurato: notifica saltata.");
    return false;
  }

  const graph = chartUrl(history, deal);
  const discount = deal.discountPercentage == null ? "Sconto non verificabile" : `-${deal.discountPercentage}%`;
  const previous = deal.oldPrice == null ? "Non indicato dal feed" : euro(deal.oldPrice);

  const payload = {
    cardsV2: [{
      cardId: "deal-alert",
      card: {
        header: {
          title: `Nuova offerta · ${deal.store}`,
          subtitle: discount
        },
        sections: [
          {
            widgets: [
              { textParagraph: { text: `<b>${escapeHtml(deal.title)}</b>` } },
              { decoratedText: { topLabel: "Prezzo attuale", text: `<b>${euro(deal.currentPrice)}</b>`, startIcon: { knownIcon: "shopping_cart" } } },
              { decoratedText: { topLabel: "Prezzo precedente dichiarato", text: previous, startIcon: { knownIcon: "DESCRIPTION" } } },
              { textParagraph: { text: `<b>Analisi AI</b><br>${escapeHtml(verdict)}` } }
            ]
          },
          {
            widgets: [
              { image: { imageUrl: graph, altText: "Storico prezzi raccolto da FogLabs Deal Radar" } },
              { buttonList: { buttons: [{ text: "Vai all'offerta", onClick: { openLink: { url: deal.url } } }] } }
            ]
          }
        ]
      }
    }]
  };

  const response = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error(`Google Chat webhook ${response.status}: ${await response.text()}`);
  return true;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
