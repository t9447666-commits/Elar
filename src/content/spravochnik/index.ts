import {
  SPRAVOCHNIK_CATEGORIES,
  type SpravochnikArticle,
  type SpravochnikCategoryMeta,
  type SpravochnikCategorySlug,
} from "./types";
import { articleDin933Din931Gost7798 } from "./articles/din-933-din-931-gost-7798-analog";
import { articleKlassyProchnostiBoltov } from "./articles/klassy-prochnosti-boltov-5-8-12-9";
import { articlePerevodShtukiVKilogrammy } from "./articles/perevod-krepezha-shtuki-v-kilogrammy";

export { SPRAVOCHNIK_CATEGORIES };
export type {
  SpravochnikArticle,
  SpravochnikCategoryMeta,
  SpravochnikCategorySlug,
};

export const SPRAVOCHNIK_ARTICLES: SpravochnikArticle[] = [
  articleDin933Din931Gost7798,
  articleKlassyProchnostiBoltov,
  articlePerevodShtukiVKilogrammy,
];

export function getAllArticles(): SpravochnikArticle[] {
  return [...SPRAVOCHNIK_ARTICLES].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export function getArticleBySlug(slug: string): SpravochnikArticle | undefined {
  return SPRAVOCHNIK_ARTICLES.find((a) => a.slug === slug);
}

export function getArticlesByCategory(
  category: SpravochnikCategorySlug
): SpravochnikArticle[] {
  return getAllArticles().filter((a) => a.category === category);
}

export function getCategoryMeta(
  slug: SpravochnikCategorySlug
): SpravochnikCategoryMeta | undefined {
  return SPRAVOCHNIK_CATEGORIES.find((c) => c.slug === slug);
}

export function getRelatedArticles(
  currentSlug: string,
  limit = 2
): SpravochnikArticle[] {
  return getAllArticles()
    .filter((a) => a.slug !== currentSlug)
    .slice(0, limit);
}
