import test from "node:test";
import assert from "node:assert/strict";
import { activePromoAmount, formatPriceWithAmount } from "../lib/utils.ts";

test("promo berlaku hanya bila lebih murah", () => {
  assert.equal(activePromoAmount({ price_amount: 100, promo_price_amount: 80 }), 80);
  assert.equal(activePromoAmount({ price_amount: 100, promo_price_amount: 100 }), null);
  assert.equal(activePromoAmount({ price_amount: 100, promo_price_amount: 120 }), null);
  assert.equal(activePromoAmount({ promo_price_amount: 80 }), 80);
  assert.equal(activePromoAmount({ price_amount: 100, promo_price_amount: 0 }), null);
});

test("teks promo dibentuk dari angka bila tidak diisi", () => {
  assert.equal(formatPriceWithAmount(1999000, "Rp 2.499.000"), "Rp 1.999.000");
});
