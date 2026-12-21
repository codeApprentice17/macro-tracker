// Asks Open Food Facts about a barcode. Not a screen itself.
import { element } from "../../core/dom.js";
import { productFood, productUrl } from "../rules/food-database.js";

// The food, or null if the database does not have it. Throws when it cannot be reached.
export async function lookUpProduct(code) {
  const response = await fetch(productUrl(code));
  if (!response.ok && response.status !== 404) throw new Error(response.status);
  return productFood((await response.json()).product);
}

export const sourceNote = () => element("p", { hidden: true }, element("small", {}, "From ",
  element("a", { href: "https://world.openfoodfacts.org", target: "_blank", rel: "noopener" }, "Open Food Facts"),
  " (ODbL), added by volunteers. Check it against the label."));
