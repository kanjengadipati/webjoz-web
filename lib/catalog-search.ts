/** Pencarian katalog. Hasilnya berupa kunci yang cocok, sehingga daftar asli (dan
 *  indeks yang dipakai untuk mengedit) tidak disaring atau diubah urutannya. */

type Item = { id?: string; name?: string; description?: string; sku?: string };
type Category = { name?: string; items?: Item[] };

export const itemKey = (item: Item, catIdx: number, itemIdx: number) => item.id ?? `${catIdx}-${itemIdx}`;

export function searchCatalog(categories: Category[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const has = (text?: string) => !!text && text.toLowerCase().includes(q);
  const items = new Set<string>();
  const cats = new Set<number>();
  categories.forEach((cat, c) => {
    const wholeCategory = has(cat.name);
    if (wholeCategory) cats.add(c);
    (cat.items ?? []).forEach((item, i) => {
      if (wholeCategory || has(item.name) || has(item.sku) || has(item.description)) {
        items.add(itemKey(item, c, i));
        cats.add(c);
      }
    });
  });
  return { items, cats };
}
