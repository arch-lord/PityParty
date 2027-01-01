import genshinItems from "../data/genshin_items.json";

// Local overrides for icons missing on paimon.moe / GitHub
const LOCAL_ITEM_ICON_OVERRIDES = {
  guide_to_elysium: "/images/items/guide_to_elysium.png",
  philosophies_of_elysium: "/images/items/philosophies_of_elysium.png",
};

export function getItemIconUrl(itemId) {
  if (LOCAL_ITEM_ICON_OVERRIDES[itemId]) {
    return LOCAL_ITEM_ICON_OVERRIDES[itemId];
  }
  return `${genshinItems.itemImageBase}${itemId}.png`;
}
