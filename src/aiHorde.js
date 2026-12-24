const API_BASE = "https://aihorde.net/api";

export async function analyzeDeal(deal, history, env) {
  if (env.AI_HORDE_ENABLED === "false") return "Analisi AI disattivata.";

  const apiKey = env.AI_HORDE_API_KEY || "0000000000";
  const priceTrail = history.slice(-12).map(p => `${new Date(p.timestamp).toISOString().slice(0, 10)}: €${p.price}`).join("; ");
  const prompt = [
    "Sei un assistente che valuta offerte e-commerce in modo prudente.",
    "Non inventare dati e non affermare che il prezzo sia il minimo storico se i dati non lo dimostrano.",
    "Rispondi in italiano in massimo 45 parole. Indica se lo sconto appare interessante, quali limiti ha la verifica e se conviene controllare condizioni/spedizione.",
    `Prodotto: ${deal.title}`,
    `Negozio: ${deal.store}`,
    `Prezzo attuale: ${deal.currentPrice} EUR`,
    `Prezzo precedente indicato dal feed: ${deal.oldPrice ?? "non disponibile"}`,
    `Sconto dichiarato dal feed: ${deal.discountPercentage ?? "non verificabile"}%`,
    `Storico raccolto da questo servizio: ${priceTrail || "nessun dato precedente"}`
  ].join("\n");

  try {
    const submit = await fetch(`${API_BASE}/v2/generate/text/async`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey,
        "Client-Agent": "FogLabsDealRadar:1.0:cloudflare-worker"
      },
      body: JSON.stringify({
        prompt,
        params: { n: 1, max_length: 120, temperature: 0.35, top_p: 0.9 },
        trusted_workers: false,
        workers: 1
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!submit.ok) throw new Error(`AI Horde submit ${submit.status}`);
    const job = await submit.json();
    if (!job.id) throw new Error("AI Horde non ha restituito un ID.");

    // Polling breve e limitato: mai loop lunghi in una singola invocazione Worker.
    // Se la coda è occupata, si usa il verdetto prudente di fallback.
    for (let attempt = 0; attempt < 2; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 1100));
      const statusResponse = await fetch(`${API_BASE}/v2/generate/text/status/${job.id}`, {
        headers: { "Client-Agent": "FogLabsDealRadar:1.0:cloudflare-worker" },
        signal: AbortSignal.timeout(8000)
      });
      if (!statusResponse.ok) break;
      const status = await statusResponse.json();
      if (status.faulted) break;
      if (status.done && status.generations?.length) {
        const text = status.generations[0]?.text?.trim();
        if (text) return text.slice(0, 700);
      }
    }
    return "Offerta da verificare: AI Horde ha accettato l'analisi, ma il risultato non è arrivato entro il tempo disponibile. Controlla storico, spedizione e prezzo finale.";
  } catch (error) {
    console.warn("AI Horde:", error);
    return "Analisi AI temporaneamente non disponibile. Verifica il prezzo finale, le spese di spedizione e lo storico prima dell'acquisto.";
  }
}
