import { motion } from "framer-motion";
import { CalendarDays, Search, Sword, Users, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import genshinItems from "../data/genshin_items.json";
import { getItemIconUrl } from "../utils/itemIcon";
import SmartImage from "./SmartImage";

const DAY_FILTERS = [
  { id: "TODAY", label: "Farmable Today" },
  { id: "ALL", label: "All Items" },
  { id: "monday", label: "Mon / Thu" },
  { id: "tuesday", label: "Tue / Fri" },
  { id: "wednesday", label: "Wed / Sat" },
];

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function formatDays(days) {
  if (!days || days.length === 0) return null;
  return (
    days
      .map((d) => d.charAt(0).toUpperCase() + d.slice(1, 3))
      .join(" / ") + " + Sun"
  );
}

export default function ItemsBrowser() {
  const [query, setQuery] = useState("");
  const [dayFilter, setDayFilter] = useState("TODAY");
  const [selectedItemId, setSelectedItemId] = useState(null);
  const detailRef = useRef(null);
  const today = WEEKDAYS[new Date().getDay()];
  const isSunday = today === "sunday";

  useEffect(() => {
    if (selectedItemId && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedItemId]);

  const charMap = useMemo(() => {
    const map = {};
    (genshinItems.characters || []).forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, []);

  const weaponMap = genshinItems.weapons || {};
  const allItems = useMemo(
    () => Object.values(genshinItems.items || {}),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q)) return false;

      if (dayFilter === "TODAY") {
        if (!item.day) return false;
        return isSunday || item.day.includes(today);
      }
      if (dayFilter !== "ALL") {
        return item.day?.includes(dayFilter);
      }
      return true;
    });
  }, [allItems, query, dayFilter, today, isSunday]);

  const isDomainView = dayFilter !== "ALL";
  const charDomainItems = useMemo(
    () => filtered.filter((i) => i.domainKind === "character"),
    [filtered]
  );
  const weaponDomainItems = useMemo(
    () => filtered.filter((i) => i.domainKind === "weapon"),
    [filtered]
  );

  const selectedItem = selectedItemId
    ? genshinItems.items[selectedItemId]
    : null;

  const renderTile = (item, idx) => {
    const cCount = item.usedByCharacters?.length || 0;
    const wCount = item.usedByWeapons?.length || 0;
    const isActive = selectedItemId === item.id;
    return (
      <motion.button
        type="button"
        key={item.id}
        className={`item-tile item-tile-btn rarity-${item.rarity || 0} ${
          isActive ? "is-selected" : ""
        }`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: Math.min(idx, 16) * 0.012 }}
        onClick={() => setSelectedItemId(isActive ? null : item.id)}
      >
        <div className="item-icon-wrap">
          <SmartImage
            src={getItemIconUrl(item.id)}
            fallbackSrc="/images/fallbacks/event-fallback.svg"
            alt={item.name}
            className="item-icon"
          />
        </div>
        <div className="item-meta">
          <h4>{item.name}</h4>
          <div className="item-sub-row">
            {item.day && (
              <span className="item-day-badge">
                <CalendarDays size={11} />
                {formatDays(item.day)}
              </span>
            )}
            {(cCount > 0 || wCount > 0) && (
              <span className="item-usage-badge">
                {cCount > 0 && (
                  <>
                    <Users size={10} /> {cCount}
                  </>
                )}
                {wCount > 0 && (
                  <>
                    <Sword size={10} /> {wCount}
                  </>
                )}
              </span>
            )}
          </div>
        </div>
      </motion.button>
    );
  };

  const renderDetailPanel = () => {
    if (!selectedItem) return null;
    return (
      <div className="item-detail-panel" ref={detailRef}>
        <div className="item-detail-head">
          <div className="item-detail-title">
            <div className="item-icon-wrap">
              <SmartImage
                src={getItemIconUrl(selectedItem.id)}
                fallbackSrc="/images/fallbacks/event-fallback.svg"
                alt={selectedItem.name}
                className="item-icon"
              />
            </div>
            <div>
              <h4>{selectedItem.name}</h4>
              {selectedItem.day && (
                <span className="item-day-badge">
                  <CalendarDays size={12} />
                  Farmable: {formatDays(selectedItem.day)}
                </span>
              )}
            </div>
          </div>
          <button
            className="item-detail-close"
            onClick={() => setSelectedItemId(null)}
            aria-label="Close item details"
          >
            <X size={15} />
          </button>
        </div>

        {selectedItem.usedByCharacters?.length > 0 && (
          <div className="usage-section">
            <span className="stat-label">
              Used by Characters ({selectedItem.usedByCharacters.length})
            </span>
            <div className="usage-chip-grid">
              {selectedItem.usedByCharacters.map((cid) => {
                const ch = charMap[cid];
                if (!ch) return null;
                return (
                  <div key={cid} className={`usage-chip rarity-${ch.rarity}`}>
                    <SmartImage
                      src={`${genshinItems.characterImageBase}${ch.id}.png`}
                      fallbackSrc="/images/fallbacks/banner-fallback.svg"
                      alt={ch.name}
                      className="usage-chip-img"
                    />
                    <span>{ch.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {selectedItem.usedByWeapons?.length > 0 && (
          <div className="usage-section">
            <span className="stat-label">
              Used by Weapons ({selectedItem.usedByWeapons.length})
            </span>
            <div className="usage-chip-grid">
              {selectedItem.usedByWeapons.map((wid) => {
                const wp = weaponMap[wid];
                if (!wp) return null;
                return (
                  <div key={wid} className={`usage-chip rarity-${wp.rarity}`}>
                    <SmartImage
                      src={`${genshinItems.weaponImageBase}${wp.id}.png`}
                      fallbackSrc="/images/fallbacks/event-fallback.svg"
                      alt={wp.name}
                      className="usage-chip-img"
                    />
                    <span>{wp.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!selectedItem.usedByCharacters?.length &&
          !selectedItem.usedByWeapons?.length && (
            <p className="muted">
              General currency, EXP, or specialty item not tied to a single
              domain ascension list.
            </p>
          )}
      </div>
    );
  };

  const shownAll = filtered.slice(0, 96);
  const selectedIsCharBook = selectedItem?.domainKind === "character";
  const selectedIsWeaponMat = selectedItem?.domainKind === "weapon";

  return (
    <section className="phase2-section">
      <div className="phase2-header">
        <div>
          <h3>
            Items Database{" "}
            <span className="section-count">{filtered.length}</span>
          </h3>
          <p className="subtitle">
            Today is{" "}
            <strong>
              {today.charAt(0).toUpperCase() + today.slice(1)}
            </strong>
            {isSunday
              ? " — all domain materials are open! Click any item to see who uses it."
              : " — click any item to see which characters & weapons use it."}
          </p>
        </div>

        <div className="search-box">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search items or materials…"
          />
        </div>
      </div>

      <div className="day-filter-bar">
        {DAY_FILTERS.map((f) => (
          <button
            key={f.id}
            className={`filter-btn ${dayFilter === f.id ? "active" : ""}`}
            onClick={() => setDayFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="empty-text">No items match your search.</p>
      ) : isDomainView ? (
        <div className="domain-groups">
          {charDomainItems.length > 0 && (
            <div className="domain-group">
              <h4 className="domain-group-title">
                <Users size={15} />
                Character Talent Books ({charDomainItems.length})
              </h4>
              <div className="items-grid">
                {charDomainItems.map((item, idx) => renderTile(item, idx))}
              </div>
              {selectedIsCharBook && (
                <div className="domain-detail-slot">{renderDetailPanel()}</div>
              )}
            </div>
          )}

          {weaponDomainItems.length > 0 && (
            <div className="domain-group">
              <h4 className="domain-group-title">
                <Sword size={15} />
                Weapon Ascension Materials ({weaponDomainItems.length})
              </h4>
              <div className="items-grid">
                {weaponDomainItems.map((item, idx) => renderTile(item, idx))}
              </div>
              {selectedIsWeaponMat && (
                <div className="domain-detail-slot">{renderDetailPanel()}</div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="items-grid">
            {shownAll.map((item, idx) => renderTile(item, idx))}
          </div>
          {filtered.length > shownAll.length && (
            <p className="muted center-note">
              Showing first {shownAll.length} of {filtered.length} items —
              refine your search to see more.
            </p>
          )}
          {renderDetailPanel()}
        </>
      )}
    </section>
  );
}
