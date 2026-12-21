// One number box for each nutrient, shared by the screens. Not a screen itself.
import { element } from "../../core/dom.js";
import { NUTRIENTS } from "../rules/food.js";

export function nutrientFields(prefix, optional = () => false, per = "") {
  const inputs = Object.fromEntries(NUTRIENTS.map(({ key }) =>
    [key, element("input", { id: `${prefix}-${key}`, inputMode: "decimal", autocomplete: "off" })]));
  return {
    inputs,
    labels: NUTRIENTS.map((nutrient) => element("label", {},
      `${nutrient.label}${per} (${nutrient.unit})${optional(nutrient) ? ", optional" : ""}`, inputs[nutrient.key])),
    values: () => Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value]))
  };
}
