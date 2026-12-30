export const GAME_THEMES = {
  genshin: {
    id: "genshin",
    label: "Celestial Astral",
    badge: "✦ Medieval Magic",
    particles: ["✦", "✧", "⋆", "✵", "✦", "✧", "⋆", "✦"],
    beamPrimary: "#38bdf8",
    beamSecondary: "#fbbf24",
    beamTip: "#fef08a",
  },
  wuwa: {
    id: "wuwa",
    label: "Tacet Frequency",
    badge: "◈ Sci-Fi Tactical",
    particles: ["▸", "◇", "▪", "⬡", "◈", "▸", "◇", "▪"],
    beamPrimary: "#22d3ee",
    beamSecondary: "#6366f1",
    beamTip: "#e0f2fe",
  },
  nte: {
    id: "nte",
    label: "Neon Kowloon",
    badge: "⚡ Hong Kong Rain",
    particles: ["│", "│", "│", "│", "│", "│", "│", "│"],
    beamPrimary: "#f43f5e",
    beamSecondary: "#22d3ee",
    beamTip: "#ffe4e6",
  },
  wwm: {
    id: "wwm",
    label: "Ink & Jianghu",
    badge: "印 Ancient China",
    particles: ["竹", "墨", "风", "云", "・", "・", "・", "・"],
    beamPrimary: "#dc2626",
    beamSecondary: "#f59e0b",
    beamTip: "#fef3c7",
  },
  "silver-palace": {
    id: "silver-palace",
    label: "Clockwork Gaslight",
    badge: "⚙ Victorian",
    particles: ["⚙", "✦", "⚙", "◆", "✧", "⚙", "◆", "✦"],
    beamPrimary: "#cbd5e1",
    beamSecondary: "#d97706",
    beamTip: "#fef9c3",
  },
  ananta: {
    id: "ananta",
    label: "Hyper Urban",
    badge: "★ Urban Pop",
    particles: ["★", "▲", "●", "✦", "★", "▲", "●", "✦"],
    beamPrimary: "#a855f7",
    beamSecondary: "#fb7185",
    beamTip: "#fae8ff",
  },
  dna: {
    id: "dna",
    label: "Abyssal Rift",
    badge: "❖ Dark Fantasy",
    particles: ["❖", "·", "✦", "·", "❖", "·", "✦", "·"],
    beamPrimary: "#e11d48",
    beamSecondary: "#9333ea",
    beamTip: "#fecdd3",
  },
};

export function getGameTheme(gameId) {
  return GAME_THEMES[gameId] || GAME_THEMES.genshin;
}
