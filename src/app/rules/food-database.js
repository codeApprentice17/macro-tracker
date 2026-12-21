// Turns an Open Food Facts product record into a food. No page or database code here.
// Data: https://world.openfoodfacts.org, under the Open Database License.

// Product barcodes are 8 to 14 digits. Returns "" for anything else.
export function cleanBarcode(text) {
  const digits = String(text ?? "").replace(/\s/g, "");
  return /^\d{8,14}$/.test(digits) ? digits : "";
}

// Readers differ in whether they keep leading zeros (a UPC is an EAN with a zero in front)
export const sameBarcode = (a, b) => Boolean(a && b) && a.replace(/^0+/, "") === b.replace(/^0+/, "");

export const productUrl = (code) =>
  `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,serving_size,serving_quantity,nutriments`;

// Where each nutrient is listed, per 100 g. "Total" carbs come first where a product has them.
const LISTED = {
  calories: ["energy-kcal"],
  protein: ["proteins"],
  carbs: ["carbohydrates-total", "carbohydrates"],
  fat: ["fat"],
  fiber: ["fiber"]
};

// What the record lists for one serving, or for 100 g where it gives no serving weight. Null without a name.
export function productFood(product) {
  const { product_name: title, brands, serving_size: size, serving_quantity: quantity, nutriments = {} } = product ?? {};
  const name = String(title ?? "").trim();
  if (!name) return null;
  const brand = String(brands ?? "").split(",")[0].trim();
  const served = Number(quantity) > 0 && Boolean(size);
  const per = {};
  for (const [key, names] of Object.entries(LISTED)) {
    const found = names.map((field) => nutriments[`${field}_100g`]).find((value) => value !== undefined && value !== "");
    if (found !== undefined && Number(found) >= 0) per[key] = Math.round(Number(found) * (served ? Number(quantity) : 100) / 10) / 10;
  }
  return {
    name: !brand || name.toLowerCase().includes(brand.toLowerCase()) ? name : `${brand} ${name}`,
    serving: served ? String(size) : "100 g",
    per
  };
}
