import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
} from "../core";
import { ItemSlot, type InventoryItem } from "../hud";

export type ShopCurrency = "coins" | "diamonds";
export type ShopTab = "buy" | "sell";

export interface ShopWallet {
  coins: number;
  diamonds: number;
}

export interface ShopListing {
  id: string;
  item: InventoryItem;
  price: number;
  currency?: ShopCurrency;
  /** Undefined = infinite stock; 0 = sold out. */
  stock?: number;
  /** Optional discount percent (e.g. 20 renders -20%). */
  discountPercent?: number;
  tag?: string;
}

export interface MerchantShopPanelProps extends McBaseProps {
  buyListings: ShopListing[];
  sellListings?: ShopListing[];
  wallet?: ShopWallet;
  defaultWallet?: ShopWallet;
  onWalletChange?: (nextWallet: ShopWallet) => void;
  onBuy?: (listing: ShopListing, quantity: number, totalCost: number) => void;
  onSell?: (listing: ShopListing, quantity: number, totalGain: number) => void;
  merchantName?: string;
  merchantTitle?: string;
  merchantIcon?: CustomIconName;
  merchantGreeting?: string;
  defaultTab?: ShopTab;
  title?: string;
}

function effectivePrice(listing: ShopListing): number {
  if (!listing.discountPercent || listing.discountPercent <= 0) return listing.price;
  return Math.max(1, Math.round(listing.price * (1 - listing.discountPercent / 100)));
}

export const MerchantShopPanel: React.FC<MerchantShopPanelProps> = ({
  buyListings,
  sellListings = [],
  wallet: controlledWallet,
  defaultWallet = { coins: 420, diamonds: 18 },
  onWalletChange,
  onBuy,
  onSell,
  merchantName = "流浪商贩 · 奥利弗",
  merchantTitle = "边境补给铺",
  merchantIcon = "hud_coin",
  merchantGreeting = "今日新到一批精良锻造材料，看看有没有合心意的？",
  defaultTab = "buy",
  title = "商人交易柜台",
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();

  const [tab, setTab] = useState<ShopTab>(defaultTab);
  const [uncontrolledWallet, setUncontrolledWallet] =
    useState<ShopWallet>(defaultWallet);
  const activeWallet = controlledWallet ?? uncontrolledWallet;

  const [buyStockMap, setBuyStockMap] = useState<Record<string, number | undefined>>(() => {
    const map: Record<string, number | undefined> = {};
    for (const l of buyListings) map[l.id] = l.stock;
    return map;
  });
  const [sellStockMap, setSellStockMap] = useState<Record<string, number | undefined>>(() => {
    const map: Record<string, number | undefined> = {};
    for (const l of sellListings) map[l.id] = l.stock;
    return map;
  });

  const listings = tab === "buy" ? buyListings : sellListings;
  const stockMap = tab === "buy" ? buyStockMap : sellStockMap;

  const [selectedId, setSelectedId] = useState<string>(() =>
    (defaultTab === "buy" ? buyListings : sellListings)[0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [errorShake, setErrorShake] = useState<{ tick: number; msg: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const msgTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (msgTimerRef.current !== null) window.clearTimeout(msgTimerRef.current);
    };
  }, []);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedId) ?? listings[0] ?? null,
    [listings, selectedId]
  );

  const selectedCurrency: ShopCurrency = selectedListing?.currency ?? "coins";
  const selectedStock = selectedListing ? stockMap[selectedListing.id] : undefined;
  const isSoldOut = selectedStock !== undefined && selectedStock <= 0;
  const unitPrice = selectedListing ? effectivePrice(selectedListing) : 0;
  const totalPrice = unitPrice * quantity;
  const currentBalance =
    selectedCurrency === "diamonds" ? activeWallet.diamonds : activeWallet.coins;
  const insufficientFunds = tab === "buy" && totalPrice > currentBalance;

  const flashSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setErrorShake(null);
    if (msgTimerRef.current !== null) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => setSuccessMsg(null), 2000);
  };

  const flashError = (msg: string) => {
    playSound("error_buzz");
    setErrorShake((prev) => ({ tick: (prev?.tick ?? 0) + 1, msg }));
    if (msgTimerRef.current !== null) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => setErrorShake(null), 1600);
  };

  const handleTabSwitch = (nextTab: ShopTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    const nextList = nextTab === "buy" ? buyListings : sellListings;
    setSelectedId(nextList[0]?.id ?? "");
    setQuantity(1);
    setErrorShake(null);
    playSound("tick");
  };

  const maxAllowedQty = () => {
    if (!selectedListing) return 1;
    const stockCap = selectedStock !== undefined ? Math.max(0, selectedStock) : 99;
    if (tab === "buy") {
      if (unitPrice <= 0) return Math.max(1, stockCap);
      const affordable = Math.floor(currentBalance / unitPrice);
      return Math.max(1, Math.min(stockCap || 1, Math.max(1, affordable)));
    }
    return Math.max(1, stockCap);
  };

  const handleConfirm = () => {
    if (!selectedListing) return;
    if (isSoldOut) {
      flashError(tab === "buy" ? "该商品已售罄" : "已无更多可出售库存");
      return;
    }
    if (tab === "buy" && totalPrice > currentBalance) {
      flashError(
        `${selectedCurrency === "diamonds" ? "钻石" : "金币"}不足，还差 ${
          totalPrice - currentBalance
        }`
      );
      return;
    }

    const nextWallet: ShopWallet = { ...activeWallet };
    if (tab === "buy") {
      nextWallet[selectedCurrency] = Math.max(0, nextWallet[selectedCurrency] - totalPrice);
      if (selectedStock !== undefined) {
        setBuyStockMap((prev) => ({
          ...prev,
          [selectedListing.id]: Math.max(0, selectedStock - quantity),
        }));
      }
      onBuy?.(selectedListing, quantity, totalPrice);
      flashSuccess(`购入 ${selectedListing.item.name} ×${quantity}`);
    } else {
      nextWallet[selectedCurrency] = nextWallet[selectedCurrency] + totalPrice;
      if (selectedStock !== undefined) {
        setSellStockMap((prev) => ({
          ...prev,
          [selectedListing.id]: Math.max(0, selectedStock - quantity),
        }));
      }
      onSell?.(selectedListing, quantity, totalPrice);
      flashSuccess(
        `出售 ${selectedListing.item.name} ×${quantity} (+${totalPrice}${
          selectedCurrency === "diamonds" ? " 钻" : " 金"
        })`
      );
    }

    if (!controlledWallet) setUncontrolledWallet(nextWallet);
    onWalletChange?.(nextWallet);
    playSound("coin_buy", "sfx");
    setQuantity(1);
  };

  return (
    <div
      className={className}
      role="region"
      aria-label={title}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 16,
        background:
          "linear-gradient(180deg, rgba(44, 34, 24, 0.98) 0%, rgba(22, 24, 22, 0.99) 100%)",
        border: "3px solid #0C0E0E",
        boxShadow:
          "inset 2px 2px 0 rgba(255, 224, 150, 0.3), inset 0 0 0 2px rgba(255, 171, 64, 0.35), var(--mc-shadow-lg)",
        color: "var(--mc-text-primary)",
        ...style,
      }}
    >
      {/* Top Counter Header + Live Wallet */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          paddingBottom: 10,
          borderBottom: "2px solid rgba(255, 213, 79, 0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <span
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(180deg, #644732 0%, #3A271C 100%)",
              border: "2.5px solid #FFD54F",
              boxShadow: "inset 1px 1px 0 #FFE082, 2px 2px 0 #0C0E0E",
            }}
          >
            <PixelIcon name={merchantIcon} size={28} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontWeight: 900,
                  fontSize: 15.5,
                  color: "#FFD54F",
                  textShadow: "var(--mc-text-shadow-md)",
                }}
              >
                {merchantName}
              </span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: "1px 6px",
                  color: "#FFE082",
                  background: "rgba(96, 62, 24, 0.72)",
                  border: "1px solid #FFAB40",
                }}
              >
                {merchantTitle}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: "#D3C8B8", marginTop: 2 }}>
              “{merchantGreeting}”
            </div>
          </div>
        </div>

        {/* Live Wallet Chips */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 10px",
              background: "rgba(22, 18, 12, 0.9)",
              border: "2px solid #FFD54F",
              boxShadow: "2px 2px 0 #0C0E0E",
            }}
          >
            <PixelIcon name="coin" size={16} />
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontWeight: 900,
                fontSize: 15,
                color: "#FFD54F",
                textShadow: "1px 1px 0 #0C0E0E",
              }}
            >
              {activeWallet.coins}
            </span>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 10px",
              background: "rgba(12, 22, 28, 0.9)",
              border: "2px solid #5AC8FA",
              boxShadow: "2px 2px 0 #0C0E0E",
            }}
          >
            <PixelIcon name="hud_diamond" size={16} />
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontWeight: 900,
                fontSize: 15,
                color: "#6BFFEC",
                textShadow: "1px 1px 0 #0C0E0E",
              }}
            >
              {activeWallet.diamonds}
            </span>
          </div>
        </div>
      </div>

      {/* Segmented Tabs: 购买 / 出售 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div
          role="tablist"
          aria-label="交易模式"
          style={{
            display: "inline-flex",
            padding: 3,
            background: "#12100E",
            border: "2px solid #0A0C0C",
            gap: 4,
          }}
        >
          {(
            [
              { id: "buy" as ShopTab, label: `购买 (${buyListings.length})` },
              { id: "sell" as ShopTab, label: `出售 (${sellListings.length})` },
            ]
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                className="mc-focusable"
                onClick={() => handleTabSwitch(t.id)}
                style={{
                  padding: "6px 16px",
                  cursor: "pointer",
                  fontWeight: 900,
                  fontSize: 13,
                  color: active ? "#141004" : "#C9D8D3",
                  background: active
                    ? "linear-gradient(180deg, #FFE066 0%, #D99B1C 100%)"
                    : "transparent",
                  border: active ? "2px solid #0C0E0E" : "2px solid transparent",
                  boxShadow: active ? "inset 1px 1px 0 #FFF8D8" : "none",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {successMsg && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 900,
              color: "#0C100D",
              background: "#4EE89B",
              border: "2px solid #0C100D",
              padding: "3px 10px",
              boxShadow: "0 0 12px rgba(78, 232, 155, 0.45)",
            }}
          >
            {successMsg}
          </span>
        )}
        {errorShake && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 900,
              color: "#FFFFFF",
              background: "#C62828",
              border: "2px solid #0C100D",
              padding: "3px 10px",
              boxShadow: "0 0 12px rgba(239, 83, 80, 0.45)",
            }}
          >
            {errorShake.msg}
          </span>
        )}
      </div>

      {/* Listings Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
          gap: 10,
        }}
      >
        {listings.map((listing) => {
          const rarity = MC_RARITY_SPECS[listing.item.rarity ?? "common"];
          const stock = stockMap[listing.id];
          const soldOut = stock !== undefined && stock <= 0;
          const unit = effectivePrice(listing);
          const currency = listing.currency ?? "coins";
          const isSelected = selectedListing?.id === listing.id;
          return (
            <div
              key={listing.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              className="mc-focusable"
              onClick={() => {
                setSelectedId(listing.id);
                setQuantity(1);
                setErrorShake(null);
                playSound("tick");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedId(listing.id);
                  setQuantity(1);
                  playSound("tick");
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: 10,
                cursor: "pointer",
                opacity: soldOut ? 0.58 : 1,
                background: isSelected
                  ? "linear-gradient(180deg, rgba(84, 62, 32, 0.92) 0%, rgba(44, 34, 22, 0.96) 100%)"
                  : "rgba(26, 26, 24, 0.88)",
                border: `2.5px solid ${isSelected ? "#FFD54F" : rarity.border}`,
                boxShadow: isSelected
                  ? "0 0 12px rgba(255, 213, 79, 0.35), 2px 2px 0 #0A0C0C"
                  : "2px 2px 0 #0A0C0C",
              }}
            >
              <ItemSlot
                item={listing.item}
                size={52}
                selected={isSelected}
                showTooltipOnHover
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(listing.id);
                  setQuantity(1);
                  playSound("tick");
                }}
              />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: 13,
                    color: rarity.color,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {listing.item.name}
                </div>

                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: "1px 5px",
                      color: rarity.color,
                      background: rarity.bg,
                      border: `1px solid ${rarity.border}`,
                    }}
                  >
                    {rarity.label}
                  </span>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: "1px 5px",
                      color: soldOut
                        ? "#FF8A80"
                        : stock === undefined
                          ? "#6BFFEC"
                          : "#DCE5D8",
                      background: soldOut ? "rgba(80, 22, 22, 0.8)" : "rgba(18, 28, 30, 0.85)",
                      border: `1px solid ${soldOut ? "#EF5350" : "#445A5C"}`,
                    }}
                  >
                    {soldOut ? "售罄" : stock === undefined ? "无限" : `库存 ${stock}`}
                  </span>
                  {listing.discountPercent && listing.discountPercent > 0 && (
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 900,
                        padding: "1px 4px",
                        color: "#141004",
                        background: "#4EE89B",
                      }}
                    >
                      -{listing.discountPercent}%
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2 }}>
                  <PixelIcon
                    name={currency === "diamonds" ? "hud_diamond" : "coin"}
                    size={13}
                  />
                  <span
                    style={{
                      fontFamily: "var(--mc-font-numeral)",
                      fontWeight: 900,
                      fontSize: 13.5,
                      color: currency === "diamonds" ? "#6BFFEC" : "#FFD54F",
                    }}
                  >
                    {unit}
                  </span>
                  {listing.discountPercent && listing.discountPercent > 0 && (
                    <span
                      style={{
                        fontSize: 10.5,
                        color: "#8A8275",
                        textDecoration: "line-through",
                      }}
                    >
                      {listing.price}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Transaction Bar */}
      {selectedListing && (
        <div
          key={errorShake ? `tx-shake-${errorShake.tick}` : "tx-bar"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            padding: "12px 14px",
            background: "rgba(16, 16, 15, 0.92)",
            border: `2.5px solid ${
              insufficientFunds || errorShake ? "#EF5350" : "#FFD54F"
            }`,
            boxShadow: insufficientFunds
              ? "0 0 12px rgba(239, 83, 80, 0.35)"
              : "0 0 10px rgba(255, 213, 79, 0.2)",
            animation:
              errorShake && !reducedMotion
                ? "mc-error-shake 0.36s ease-in-out"
                : "none",
          }}
        >
          {/* Selected Item Summary */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <PixelIcon
              name={selectedListing.item.icon ?? "sparkle"}
              size={28}
            />
            <div>
              <div style={{ fontWeight: 900, fontSize: 13.5, color: "#FFF5D0" }}>
                {selectedListing.item.name}
              </div>
              <div style={{ fontSize: 11, color: "#9C968B" }}>
                单价 {unitPrice} {selectedCurrency === "diamonds" ? "钻石" : "金币"}
              </div>
            </div>
          </div>

          {/* Quantity Controls: [-] [qty] [+] [MAX] */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              aria-label="减少数量"
              className="mc-focusable"
              onClick={() => {
                setQuantity((q) => Math.max(1, q - 1));
                playSound("tick");
              }}
              style={{
                width: 30,
                height: 30,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "#F4F9F7",
                background: "#353738",
                border: "2px solid #0C0E0E",
                boxShadow: "inset 1px 1px 0 #707476",
              }}
            >
              <PixelIcon name="minus" size={12} color="#F4F9F7" />
            </button>
            <span
              style={{
                minWidth: 38,
                textAlign: "center",
                fontFamily: "var(--mc-font-mono)",
                fontWeight: 900,
                fontSize: 15,
                color: "#FFD54F",
                padding: "3px 6px",
                background: "#1E2022",
                border: "2px solid #0C0E0E",
              }}
            >
              {quantity}
            </span>
            <button
              type="button"
              aria-label="增加数量"
              className="mc-focusable"
              onClick={() => {
                const cap = selectedStock !== undefined ? Math.max(1, selectedStock) : 99;
                setQuantity((q) => Math.min(cap, q + 1));
                playSound("tick");
              }}
              style={{
                width: 30,
                height: 30,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "#F4F9F7",
                background: "#353738",
                border: "2px solid #0C0E0E",
                boxShadow: "inset 1px 1px 0 #707476",
              }}
            >
              <PixelIcon name="plus" size={12} color="#F4F9F7" />
            </button>
            <button
              type="button"
              className="mc-focusable"
              onClick={() => {
                setQuantity(maxAllowedQty());
                playSound("tick");
              }}
              style={{
                height: 30,
                padding: "0 9px",
                cursor: "pointer",
                fontFamily: "var(--mc-font-mono)",
                fontWeight: 900,
                fontSize: 11,
                color: "#FFD54F",
                background: "#2A251B",
                border: "2px solid #B58D2E",
              }}
            >
              MAX
            </button>
          </div>

          {/* Total Price + Confirm */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10.5, color: "#9C968B" }}>
                {tab === "buy" ? "总价" : "预计获得"}
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontFamily: "var(--mc-font-numeral)",
                  fontWeight: 900,
                  fontSize: 16,
                  color: insufficientFunds
                    ? "#EF5350"
                    : selectedCurrency === "diamonds"
                      ? "#6BFFEC"
                      : "#FFD54F",
                }}
              >
                <PixelIcon
                  name={selectedCurrency === "diamonds" ? "hud_diamond" : "coin"}
                  size={15}
                />
                {totalPrice}
              </div>
            </div>

            <button
              type="button"
              className="mc-focusable"
              onClick={handleConfirm}
              style={{
                padding: "9px 20px",
                fontWeight: 900,
                fontSize: 13.5,
                cursor: isSoldOut ? "not-allowed" : "pointer",
                color: isSoldOut
                  ? "#8A8275"
                  : insufficientFunds
                    ? "#FFFFFF"
                    : "#141004",
                background: isSoldOut
                  ? "#3A3936"
                  : insufficientFunds
                    ? "linear-gradient(180deg, #E53935 0%, #B71C1C 100%)"
                    : tab === "buy"
                      ? "linear-gradient(180deg, #FFE066 0%, #D99B1C 100%)"
                      : "linear-gradient(180deg, #5AF0A4 0%, #2EC47A 100%)",
                border: "2.5px solid #0A0C0C",
                boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.35), 2px 2px 0 #0A0C0C",
              }}
            >
              {isSoldOut
                ? "已售罄"
                : insufficientFunds
                  ? "余额不足"
                  : tab === "buy"
                    ? "确认购买"
                    : "确认出售"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
