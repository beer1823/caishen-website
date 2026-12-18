const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const tradingHtml = fs.readFileSync(
    path.join(__dirname, "..", "trading.html"),
    "utf8"
);
const assetsHtml = fs.readFileSync(
    path.join(__dirname, "..", "taisan.html"),
    "utf8"
);

const tradingScript = tradingHtml.match(/<script>([\s\S]*?)<\/script>/i)?.[1] || "";
const assetsScript = assetsHtml.match(/<script>([\s\S]*?)<\/script>/i)?.[1] || "";

test("ticker state declares initialEquity before realtime updates", () => {
    assert.match(tradingScript, /\blet\s+initialEquity\s*=\s*null\s*;/);
});

test("completed demo trades persist balances and order history", () => {
    assert.match(tradingScript, /localStorage\.setItem\(["']balanceUSDT["'],\s*String\(balanceUSDT\)\)/);
    assert.match(tradingScript, /localStorage\.setItem\(["']balanceBTC["'],\s*String\(balanceBTC\)\)/);
    assert.match(tradingScript, /localStorage\.setItem\(["']orders["'],\s*JSON\.stringify\(orders\)\)/);
    assert.match(tradingScript, /localStorage\.getItem\(["']orders["']\)/);
});

test("completed orders are shown in the filled-orders tab", () => {
    assert.match(tradingHtml, /id=["']filledTab["']/);
    assert.match(tradingScript, /historyMode\s*=\s*["']filled["']/);
    assert.match(tradingScript, /\$\(["']filledTab["']\)/);
});

test("asset total includes BTC valued at the last market price", () => {
    assert.match(tradingScript, /localStorage\.setItem\(["']lastBTCPrice["'],\s*String\(currentPrice\)\)/);
    assert.match(assetsHtml, /localStorage\.getItem\(["']lastBTCPrice["']\)/);
    assert.match(assetsHtml, /usdt\s*\+\s*btc\s*\*\s*btcPrice/);
});

test("market trades execute using the latest ticker price", () => {
    assert.match(tradingScript, /let\s+orderType\s*=\s*["']market["']/);
    assert.match(tradingScript, /orderType\s*===\s*["']market["']\s*\?\s*currentPrice\s*:\s*Number\(priceInput\.value\)/);
    assert.match(tradingScript, /priceInput\.value\s*=\s*currentPrice\.toFixed\(2\)/);
});

test("portfolio value is refreshed from live BTC price on both pages", () => {
    assert.match(tradingScript, /totalEquity/);
    assert.match(tradingScript, /balanceBTC\s*\*\s*btcMarketPrice/);
    assert.match(assetsScript, /wss:\/\/stream\.binance\.com:9443\/ws\/btcusdt@ticker/);
    assert.match(assetsScript, /updateAssets\(\)/);
});

test("orders remain pending for 30 seconds before settlement", () => {
    assert.match(tradingScript, /const\s+ORDER_SETTLEMENT_DELAY_MS\s*=\s*30_000/);
    assert.match(tradingHtml, /id=["']pendingTab["']/);
    assert.match(tradingScript, /status:\s*["']pending["']/);
    assert.match(tradingScript, /executeAt:\s*placedAt\s*\+\s*ORDER_SETTLEMENT_DELAY_MS/);
    assert.match(tradingScript, /function\s+processPendingOrders\s*\(/);
});

test("placed orders are pinned to their time and price on the chart", () => {
    assert.match(tradingScript, /function\s+drawOrderMarkers\s*\(/);
    assert.match(tradingScript, /drawOrderMarkers\(visible,\s*slot,\s*chartWidth,\s*chartHeight,\s*y\)/);
    assert.match(tradingScript, /Number\(order\.placedAt\)/);
    assert.match(tradingScript, /Number\(order\.referencePrice\)/);
});
