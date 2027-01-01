import { BookmarkPlus, Clock, RotateCcw, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import genshinItems from "../data/genshin_items.json";
import { getItemIconUrl } from "../utils/itemIcon";
import SmartImage from "./SmartImage";

const ASC_LEVEL_RANGES = [
  { asc: 0, min: 1, max: 20 },
  { asc: 1, min: 20, max: 40 },
  { asc: 2, min: 40, max: 50 },
  { asc: 3, min: 50, max: 60 },
  { asc: 4, min: 60, max: 70 },
  { asc: 5, min: 70, max: 80 },
  { asc: 6, min: 80, max: 90 },
];

const QUICK_PRESETS = [
  { label: "1 → 90", fl: 1, fa: 0, tl: 90, ta: 6 },
  { label: "1 → 80", fl: 1, fa: 0, tl: 80, ta: 5 },
  { label: "60 → 90", fl: 60, fa: 3, tl: 90, ta: 6 },
  { label: "70 → 90", fl: 70, fa: 4, tl: 90, ta: 6 },
  { label: "80 → 90", fl: 80, fa: 5, tl: 90, ta: 6 },
];

const PLAN_STORAGE_KEY = "pityparty_calc_plans_v1";
const INV_STORAGE_KEY = "pityparty_inventory_v1";

function loadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function addMat(map, id, amount) {
  if (!id || !amount || amount <= 0) return;
  map[id] = (map[id] || 0) + amount;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function minAscForLevel(level) {
  if (level > 80) return 6;
  if (level > 70) return 5;
  if (level > 60) return 4;
  if (level > 50) return 3;
  if (level > 40) return 2;
  if (level > 20) return 1;
  return 0;
}

function maxAscForLevel(level) {
  if (level >= 80) return 6;
  if (level >= 70) return 5;
  if (level >= 60) return 4;
  if (level >= 50) return 3;
  if (level >= 40) return 2;
  if (level >= 20) return 1;
  return 0;
}

function classifyMaterial(char, id) {
  if (id === "mora") return "mora";
  if (id === "heros_wit" || id === "adventurers_experience" || id === "wanderes_advice") {
    return "exp";
  }
  if (id === "crown_of_insight") return "crown";
  if (char.material?.book?.includes(id)) return "book";
  if (char.material?.boss === id) return "weekly";
  if (char.material?.common?.includes(id)) return "common";
  // Step 1 (index 1) slot 1 in ascension is the world boss material;
  // Step 0 slot 1 is the local specialty plant.
  const worldBossId = char.ascension?.[1]?.items?.[1]?.id;
  if (worldBossId && id === worldBossId) return "boss";
  const localSpecId = char.ascension?.[0]?.items?.[1]?.id;
  if (localSpecId && id === localSpecId) return "specialty";
  return "gem";
}

function computeTotals(char, fromLvl, toLvl, fromAsc, toAsc, talentsFrom, talentsTo) {
  const mats = {};
  let totalMora = 0;

  const expTable = genshinItems.characterExp;
  const startExp = expTable[Math.max(0, fromLvl - 1)] || 0;
  const endExp = expTable[Math.min(expTable.length - 1, toLvl - 1)] || 0;
  const expNeeded = Math.max(0, endExp - startExp);

  if (expNeeded > 0) {
    const wit = Math.floor(expNeeded / 20000);
    const rem1 = expNeeded - wit * 20000;
    const adv = Math.floor(rem1 / 5000);
    const rem2 = rem1 - adv * 5000;
    const wand = Math.ceil(rem2 / 1000);
    addMat(mats, "heros_wit", wit);
    addMat(mats, "adventurers_experience", adv);
    addMat(mats, "wanderes_advice", wand);
    totalMora += Math.round(expNeeded / 5);
  }

  for (let a = fromAsc; a < toAsc; a++) {
    const step = char.ascension[a];
    if (!step) continue;
    totalMora += step.mora || 0;
    step.items.forEach((it) => addMat(mats, it.id, it.amount));
  }

  const talentCosts = genshinItems.talentCosts;
  const books = char.material?.book || [];
  const commons = char.material?.common || [];
  const boss = char.material?.boss;

  for (let i = 0; i < 3; i++) {
    const f = talentsFrom[i];
    const t = talentsTo[i];
    for (let lvl = f; lvl < t; lvl++) {
      const tier = talentCosts[lvl - 1];
      if (!tier) continue;
      totalMora += tier.mora || 0;
      const bookId = books[tier.bookRarity - 2];
      const commonId = commons[tier.commonRarity - 1];
      addMat(mats, bookId, tier.bookAmount);
      addMat(mats, commonId, tier.commonAmount);
      addMat(mats, boss, tier.bossMaterial);
      addMat(mats, "crown_of_insight", tier.eventMaterial);
    }
  }

  if (totalMora > 0) {
    mats.mora = totalMora;
  }

  const priority = [
    "mora",
    "heros_wit",
    "adventurers_experience",
    "wanderes_advice",
    "crown_of_insight",
  ];

  const entries = Object.entries(mats).map(([id, amount]) => ({
    id,
    amount,
    role: classifyMaterial(char, id),
    meta: genshinItems.items[id] || { id, name: id.replaceAll("_", " ") },
  }));

  entries.sort((a, b) => {
    const pa = priority.indexOf(a.id);
    const pb = priority.indexOf(b.id);
    if (pa !== -1 || pb !== -1) {
      return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
    }
    return a.meta.name.localeCompare(b.meta.name);
  });

  return entries;
}

/**
 * Estimates WL8/9 min–max resin & respawn days for everything STILL MISSING.
 */
function computeFarmingEstimates(char, entries, inventory) {
  const missingOf = (id, req) => Math.max(0, req - (inventory[id] || 0));

  let moraMissing = 0;
  let expMissing = 0;
  let bossMissing = 0;
  let weeklyMissing = 0;
  let specialtyMissing = 0;
  let bookEq3 = 0; // converted into 3-star ("Guide") book equivalents

  const books = char.material?.book || [];

  entries.forEach((e) => {
    const miss = missingOf(e.id, e.amount);
    if (miss <= 0) return;

    if (e.id === "mora") moraMissing += miss;
    else if (e.id === "heros_wit") expMissing += miss * 20000;
    else if (e.id === "adventurers_experience") expMissing += miss * 5000;
    else if (e.id === "wanderes_advice") expMissing += miss * 1000;
    else if (e.role === "boss") bossMissing += miss;
    else if (e.role === "weekly") weeklyMissing += miss;
    else if (e.role === "specialty") specialtyMissing += miss;
    else if (e.role === "book") {
      const idx = books.indexOf(e.id);
      if (idx === 0) bookEq3 += miss / 3;
      else if (idx === 1) bookEq3 += miss;
      else if (idx === 2) bookEq3 += miss * 3;
    }
  });

  // Mora Ley Line: 60,000 Mora per 20 resin (WL8/9)
  const moraMinResin = moraMissing > 0 ? Math.ceil(moraMissing / 60000) * 20 : 0;
  const moraMaxResin = moraMinResin;

  // EXP Ley Line: ~100k–140k EXP per 20 resin
  const expMinResin = expMissing > 0 ? Math.ceil(expMissing / 140000) * 20 : 0;
  const expMaxResin = expMissing > 0 ? Math.ceil(expMissing / 100000) * 20 : 0;

  // Talent Domain IV: ~2.2–4.5 Guide (3★) equivalents per 20 resin run
  const bookMinResin = bookEq3 > 0 ? Math.ceil(bookEq3 / 4.5) * 20 : 0;
  const bookMaxResin = bookEq3 > 0 ? Math.ceil(bookEq3 / 2.2) * 20 : 0;

  // World Boss: 2–3 drops per 40 resin run
  const bossMinResin = bossMissing > 0 ? Math.ceil(bossMissing / 3) * 40 : 0;
  const bossMaxResin = bossMissing > 0 ? Math.ceil(bossMissing / 2) * 40 : 0;

  // Weekly Boss: ~2–3 drops per week (30/60 resin)
  const weeklyMinWeeks = weeklyMissing > 0 ? Math.ceil(weeklyMissing / 3) : 0;
  const weeklyMaxWeeks = weeklyMissing > 0 ? Math.ceil(weeklyMissing / 2) : 0;

  // Local Specialty plants: ~55–70 per world map sweep, 48h respawn
  const specMinSweeps = specialtyMissing > 0 ? Math.ceil(specialtyMissing / 70) : 0;
  const specMaxSweeps = specialtyMissing > 0 ? Math.ceil(specialtyMissing / 50) : 0;

  const totalMinResin = moraMinResin + expMinResin + bookMinResin + bossMinResin;
  const totalMaxResin = moraMaxResin + expMaxResin + bookMaxResin + bossMaxResin;

  return {
    totalMinResin,
    totalMaxResin,
    minDays: totalMinResin > 0 ? Math.ceil(totalMinResin / 180) : 0,
    maxDays: totalMaxResin > 0 ? Math.ceil(totalMaxResin / 180) : 0,
    rows: [
      moraMissing > 0 && {
        label: "Mora Ley Lines",
        detail: `${moraMissing.toLocaleString()} Mora`,
        range: `${moraMinResin} resin`,
      },
      expMissing > 0 && {
        label: "EXP Ley Lines",
        detail: `${Math.round(expMissing / 20000)} Wit eq.`,
        range: `${expMinResin}–${expMaxResin} resin`,
      },
      bookEq3 > 0 && {
        label: "Talent Domains",
        detail: `${bookEq3.toFixed(1)} Guide eq.`,
        range: `${bookMinResin}–${bookMaxResin} resin`,
      },
      bossMissing > 0 && {
        label: "World Bosses",
        detail: `${bossMissing} drops (2–3/run)`,
        range: `${bossMinResin}–${bossMaxResin} resin`,
      },
      weeklyMissing > 0 && {
        label: "Weekly Bosses",
        detail: `${weeklyMissing} drops (2–3/wk)`,
        range: `${weeklyMinWeeks}–${weeklyMaxWeeks} wk`,
      },
      specialtyMissing > 0 && {
        label: "Plants / Specialties",
        detail: `${specialtyMissing} needed (48h respawn)`,
        range:
          specMaxSweeps <= 1
            ? "1 route today"
            : `${(specMinSweeps - 1) * 2}–${(specMaxSweeps - 1) * 2}d respawn`,
      },
    ].filter(Boolean),
  };
}

export default function AscensionCalculator() {
  const chars = genshinItems.characters;
  const defaultChar = chars.find((c) => c.id === "furina") || chars[0];

  const [charQuery, setCharQuery] = useState("");
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [selectedId, setSelectedId] = useState(defaultChar.id);

  const [fromLvl, setFromLvl] = useState(1);
  const [toLvl, setToLvl] = useState(90);
  const [fromLvlText, setFromLvlText] = useState("1");
  const [toLvlText, setToLvlText] = useState("90");

  const [fromAsc, setFromAsc] = useState(0);
  const [toAsc, setToAsc] = useState(6);
  const [talentsFrom, setTalentsFrom] = useState([1, 1, 1]);
  const [talentsTo, setTalentsTo] = useState([1, 9, 9]);
  const [plans, setPlans] = useState(() => loadJson(PLAN_STORAGE_KEY, []));
  const [inventory, setInventory] = useState(() => loadJson(INV_STORAGE_KEY, {}));

  useEffect(() => {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plans));
    } catch {
      // ignore storage errors
    }
  }, [plans]);

  useEffect(() => {
    try {
      window.localStorage.setItem(INV_STORAGE_KEY, JSON.stringify(inventory));
    } catch {
      // ignore storage errors
    }
  }, [inventory]);

  const char = useMemo(
    () => chars.find((c) => c.id === selectedId) || defaultChar,
    [chars, selectedId, defaultChar]
  );

  const filteredChars = useMemo(() => {
    const q = charQuery.trim().toLowerCase();
    if (!q) return chars;
    return chars.filter((c) => c.name.toLowerCase().includes(q));
  }, [chars, charQuery]);

  const visibleSuggestions = filteredChars.slice(0, 6);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [charQuery]);

  const pickCharacter = (cid) => {
    setSelectedId(cid);
    setCharQuery("");
    setHighlightedIdx(0);
  };

  const handleSearchKeyDown = (e) => {
    if (!charQuery.trim() || visibleSuggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % visibleSuggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx(
        (prev) => (prev - 1 + visibleSuggestions.length) % visibleSuggestions.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = visibleSuggestions[highlightedIdx] || visibleSuggestions[0];
      if (chosen) pickCharacter(chosen.id);
    } else if (e.key === "Escape") {
      setCharQuery("");
    }
  };

  const commitFromLevel = (raw) => {
    const parsed = parseInt(raw, 10);
    const n = Number.isNaN(parsed) ? fromLvl : clamp(parsed, 1, 90);
    setFromLvl(n);
    setFromLvlText(String(n));

    const minA = minAscForLevel(n);
    const maxA = maxAscForLevel(n);
    const nextFromAsc = clamp(fromAsc, minA, maxA);
    setFromAsc(nextFromAsc);

    if (n > toLvl) {
      setToLvl(n);
      setToLvlText(String(n));
    }
    if (nextFromAsc > toAsc) {
      setToAsc(nextFromAsc);
    }
  };

  const commitToLevel = (raw) => {
    const parsed = parseInt(raw, 10);
    const n = Number.isNaN(parsed) ? toLvl : clamp(parsed, fromLvl, 90);
    setToLvl(n);
    setToLvlText(String(n));

    const minA = Math.max(fromAsc, minAscForLevel(n));
    const maxA = maxAscForLevel(n);
    setToAsc(clamp(toAsc, minA, maxA));
  };

  const handleFromAscChange = (newAsc) => {
    const range = ASC_LEVEL_RANGES[newAsc];
    setFromAsc(newAsc);
    const nextFromLvl = clamp(fromLvl, range.min, range.max);
    if (nextFromLvl !== fromLvl) {
      setFromLvl(nextFromLvl);
      setFromLvlText(String(nextFromLvl));
    }
    if (newAsc > toAsc) setToAsc(newAsc);
    if (nextFromLvl > toLvl) {
      setToLvl(nextFromLvl);
      setToLvlText(String(nextFromLvl));
    }
  };

  const handleToAscChange = (newAsc) => {
    const clampedAsc = Math.max(fromAsc, newAsc);
    const range = ASC_LEVEL_RANGES[clampedAsc];
    setToAsc(clampedAsc);
    if (toLvl > range.max) {
      setToLvl(range.max);
      setToLvlText(String(range.max));
    } else if (toLvl < range.min) {
      setToLvl(range.min);
      setToLvlText(String(range.min));
    }
  };

  const applyPreset = (p) => {
    setFromLvl(p.fl);
    setFromLvlText(String(p.fl));
    setFromAsc(p.fa);
    setToLvl(p.tl);
    setToLvlText(String(p.tl));
    setToAsc(p.ta);
  };

  const setOwned = (itemId, rawValue) => {
    const digits = rawValue.replace(/[^\d]/g, "");
    setInventory((prev) => {
      const next = { ...prev };
      if (!digits) delete next[itemId];
      else next[itemId] = parseInt(digits, 10);
      return next;
    });
  };

  const resetInventory = () => {
    setInventory({});
  };

  const totals = useMemo(
    () =>
      computeTotals(
        char,
        fromLvl,
        Math.max(fromLvl, toLvl),
        fromAsc,
        Math.max(fromAsc, toAsc),
        talentsFrom,
        talentsTo.map((v, i) => Math.max(v, talentsFrom[i]))
      ),
    [char, fromLvl, toLvl, fromAsc, toAsc, talentsFrom, talentsTo]
  );

  const estimates = useMemo(
    () => computeFarmingEstimates(char, totals, inventory),
    [char, totals, inventory]
  );

  const savePlan = () => {
    const entry = {
      id: `${char.id}-${Date.now()}`,
      charId: char.id,
      name: char.name,
      summary: `Lv ${fromLvl} (A${fromAsc}) → ${toLvl} (A${toAsc}) · Talents ${talentsTo.join("/")}`,
      mora: totals.find((t) => t.id === "mora")?.amount || 0,
    };
    setPlans((prev) => [entry, ...prev.slice(0, 9)]);
  };

  const removePlan = (planId) => {
    setPlans((prev) => prev.filter((p) => p.id !== planId));
  };

  const talentLabels = ["Normal Attack", "Elemental Skill", "Elemental Burst"];
  const hasOwned = Object.keys(inventory).length > 0;

  return (
    <section className="phase2-section">
      <div className="phase2-header">
        <div>
          <h3>Ascension &amp; Talent Calculator</h3>
          <p className="subtitle">
            Enter what you already own to see remaining needs &amp; estimated
            <strong> min–max resin</strong> (WL8/9 rates).
          </p>
        </div>
        <div className="calc-header-actions">
          {hasOwned && (
            <button className="calc-reset-btn" onClick={resetInventory}>
              <RotateCcw size={13} />
              <span>Reset Owned</span>
            </button>
          )}
          <button className="calc-save-btn" onClick={savePlan}>
            <BookmarkPlus size={15} />
            <span>Save to Plan</span>
          </button>
        </div>
      </div>

      <div className="calc-layout">
        <div className="calc-controls">
          <div className="calc-char-preview">
            <SmartImage
              src={`${genshinItems.characterImageBase}${char.id}.png`}
              fallbackSrc="/images/fallbacks/banner-fallback.svg"
              alt={char.name}
              className="calc-char-img"
            />
            <div>
              <h4>{char.name}</h4>
              <div className="tag-row">
                <span className="version-pill">{char.rarity}★</span>
                {char.element && (
                  <span className="category-pill">
                    {char.element.toUpperCase()}
                  </span>
                )}
                {char.weapon && (
                  <span className="category-pill">
                    {char.weapon.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="calc-search-wrap">
            <label className="calc-field">
              <span>Find Character (↑ ↓ + Enter)</span>
              <div className="calc-search-input-row">
                <Search size={14} />
                <input
                  value={charQuery}
                  onChange={(e) => setCharQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Type e.g. Danica, Furina…"
                  aria-activedescendant={
                    charQuery.trim() && visibleSuggestions[highlightedIdx]
                      ? `calc-sug-${visibleSuggestions[highlightedIdx].id}`
                      : undefined
                  }
                />
              </div>
            </label>

            {charQuery.trim() && (
              <div className="calc-suggestions" role="listbox">
                {visibleSuggestions.length === 0 ? (
                  <div className="calc-no-match">No matching character.</div>
                ) : (
                  visibleSuggestions.map((c, i) => (
                    <button
                      type="button"
                      id={`calc-sug-${c.id}`}
                      role="option"
                      aria-selected={i === highlightedIdx}
                      key={c.id}
                      className={`calc-suggestion-btn ${
                        i === highlightedIdx ? "is-first" : ""
                      }`}
                      onMouseEnter={() => setHighlightedIdx(i)}
                      onClick={() => pickCharacter(c.id)}
                    >
                      <SmartImage
                        src={`${genshinItems.characterImageBase}${c.id}.png`}
                        fallbackSrc="/images/fallbacks/banner-fallback.svg"
                        alt={c.name}
                        className="usage-chip-img"
                      />
                      <span>{c.name}</span>
                      <span className="muted">{c.rarity}★</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <label className="calc-field">
            <span>Selected Character</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {chars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.rarity}★)
                </option>
              ))}
            </select>
          </label>

          <div className="preset-row">
            {QUICK_PRESETS.map((p) => (
              <button
                type="button"
                key={p.label}
                className="preset-chip"
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="calc-row-2">
            <label className="calc-field">
              <span>Current Lv</span>
              <input
                type="text"
                inputMode="numeric"
                value={fromLvlText}
                onChange={(e) =>
                  setFromLvlText(e.target.value.replace(/[^\d]/g, ""))
                }
                onBlur={() => commitFromLevel(fromLvlText)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitFromLevel(fromLvlText);
                }}
              />
            </label>
            <label className="calc-field">
              <span>Target Lv</span>
              <input
                type="text"
                inputMode="numeric"
                value={toLvlText}
                onChange={(e) =>
                  setToLvlText(e.target.value.replace(/[^\d]/g, ""))
                }
                onBlur={() => commitToLevel(toLvlText)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitToLevel(toLvlText);
                }}
              />
            </label>
          </div>

          <div className="calc-row-2">
            <label className="calc-field">
              <span>Current Asc</span>
              <select
                value={fromAsc}
                onChange={(e) => handleFromAscChange(Number(e.target.value))}
              >
                {ASC_LEVEL_RANGES.map((l) => (
                  <option key={l.asc} value={l.asc}>
                    A{l.asc} ({l.min}–{l.max})
                  </option>
                ))}
              </select>
            </label>
            <label className="calc-field">
              <span>Target Asc</span>
              <select
                value={toAsc}
                onChange={(e) => handleToAscChange(Number(e.target.value))}
              >
                {ASC_LEVEL_RANGES.map((l) => (
                  <option key={l.asc} value={l.asc} disabled={l.asc < fromAsc}>
                    A{l.asc} ({l.min}–{l.max})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="calc-talents">
            <span className="stat-label">Talents (Current → Target)</span>
            {talentLabels.map((label, i) => (
              <div className="talent-row" key={label}>
                <span>{label}</span>
                <div className="talent-inputs">
                  <select
                    value={talentsFrom[i]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTalentsFrom((prev) =>
                        prev.map((x, idx) => (idx === i ? val : x))
                      );
                      if (val > talentsTo[i]) {
                        setTalentsTo((prev) =>
                          prev.map((x, idx) => (idx === i ? val : x))
                        );
                      }
                    }}
                  >
                    {Array.from({ length: 10 }, (_, k) => k + 1).map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                  <span>→</span>
                  <select
                    value={talentsTo[i]}
                    onChange={(e) => {
                      const val = Math.max(talentsFrom[i], Number(e.target.value));
                      setTalentsTo((prev) =>
                        prev.map((x, idx) => (idx === i ? val : x))
                      );
                    }}
                  >
                    {Array.from({ length: 10 }, (_, k) => k + 1).map((lv) => (
                      <option key={lv} value={lv} disabled={lv < talentsFrom[i]}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="calc-results">
          {estimates.rows.length > 0 && (
            <div className="resin-panel">
              <div className="resin-head">
                <span className="resin-title">
                  <Clock size={14} />
                  EST. RESIN &amp; FARMING TIME
                </span>
                <span className="resin-total">
                  {estimates.totalMinResin === estimates.totalMaxResin
                    ? `${estimates.totalMinResin.toLocaleString()} Resin`
                    : `${estimates.totalMinResin.toLocaleString()}–${estimates.totalMaxResin.toLocaleString()} Resin`}
                  {estimates.maxDays > 0 && (
                    <span className="resin-days">
                      {" "}
                      ({estimates.minDays}–{estimates.maxDays}d @ 180/day)
                    </span>
                  )}
                </span>
              </div>
              <div className="resin-grid">
                {estimates.rows.map((row) => (
                  <div className="resin-cell" key={row.label}>
                    <span className="resin-label">{row.label}</span>
                    <strong className="resin-range">{row.range}</strong>
                    <span className="resin-detail">{row.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h4>
            Required Materials ({totals.length}) — Lv {fromLvl} (A{fromAsc}) →{" "}
            {toLvl} (A{toAsc})
          </h4>
          {totals.length === 0 ? (
            <p className="empty-text">
              Increase target level, ascension, or talents to calculate.
            </p>
          ) : (
            <div className="items-grid calc-items-grid">
              {totals.map((entry) => {
                const owned = inventory[entry.id] || 0;
                const need = Math.max(0, entry.amount - owned);
                const covered = need === 0;
                return (
                  <div
                    key={entry.id}
                    className={`item-tile calc-mat-tile rarity-${entry.meta.rarity || 0} ${
                      covered ? "is-covered" : ""
                    }`}
                  >
                    <div className="calc-mat-top">
                      <div className="item-icon-wrap">
                        <SmartImage
                          src={getItemIconUrl(entry.id)}
                          fallbackSrc="/images/fallbacks/event-fallback.svg"
                          alt={entry.meta.name}
                          className="item-icon"
                        />
                      </div>
                      <div className="item-meta">
                        <h4>{entry.meta.name}</h4>
                        <span className="calc-amt">
                          {covered
                            ? "✓ Enough"
                            : `Need ${need.toLocaleString()}`}
                        </span>
                        <span className="calc-req-sub">
                          Total: {entry.amount.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <label className="have-input-row">
                      <span>Have</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={owned > 0 ? String(owned) : ""}
                        placeholder="0"
                        onChange={(e) => setOwned(entry.id, e.target.value)}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          )}

          {plans.length > 0 && (
            <div className="saved-plans">
              <h4>Saved Build Plan</h4>
              {plans.map((p) => (
                <div className="plan-row" key={p.id}>
                  <div>
                    <strong>{p.name}</strong>
                    <span className="muted"> — {p.summary}</span>
                  </div>
                  <div className="plan-right">
                    <span className="mono-accent">
                      {p.mora.toLocaleString()} Mora
                    </span>
                    <button
                      className="plan-del-btn"
                      onClick={() => removePlan(p.id)}
                      title="Remove from plan"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
