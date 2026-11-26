/** Prints the catalog fields the image generator needs (see make_cans.py). */
import { productSlug } from "../../prisma/data/build";
import { products } from "../../src/data/catalog";

console.log(
  JSON.stringify(
    products.map((p) => ({
      code: p.code,
      name: p.name,
      unit: p.unit,
      parts: p.parts ?? 1,
      slug: productSlug(p),
    })),
  ),
);
