export type SpravochnikCategorySlug =
  | "standarty"
  | "prochnost-i-pokrytiya"
  | "snabzhenie-i-raschet";

export type SpravochnikDiagramType =
  | "bolt-thread-compare"
  | "strength-chart"
  | "weight-formula"
  | "nut-height-compare"
  | "stainless-a2-a4-compare"
  | "incoming-qc-steps";

export interface SpravochnikCategoryMeta {
  slug: SpravochnikCategorySlug;
  title: string;
  shortTitle: string;
  description: string;
}

export const SPRAVOCHNIK_CATEGORIES: SpravochnikCategoryMeta[] = [
  {
    slug: "standarty",
    title: "Стандарты DIN / ГОСТ / ISO",
    shortTitle: "Стандарты",
    description:
      "Взаимозаменяемость болтов, гаек, шайб и шпилек, отличия по размеру под ключ, длине резьбы и допускам.",
  },
  {
    slug: "prochnost-i-pokrytiya",
    title: "Прочность, стали и покрытия",
    shortTitle: "Прочность и покрытия",
    description:
      "Расшифровка классов прочности 5.8–12.9, подбор нержавеющих сталей A2/A4 и антикоррозионных покрытий.",
  },
  {
    slug: "snabzhenie-i-raschet",
    title: "Снабжение, расчёт и приёмка",
    shortTitle: "Снабжение и расчёт",
    description:
      "Перевод штук в килограммы, входной контроль партий, сборка оптовых спецификаций от 30 000 ₽.",
  },
];

export const DEFAULT_AUTHOR = "Клокова Валерия";
export const DEFAULT_AUTHOR_ROLE =
  "Инженер-технолог по крепежу и стандартизации, ELAR.GROUP";

export interface SpravochnikTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface SpravochnikSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: SpravochnikTable;
  callout?: {
    type: "tip" | "warning";
    title: string;
    text: string;
  };
}

export interface SpravochnikFaqItem {
  q: string;
  a: string;
}

export interface SpravochnikRelatedFacet {
  href: string;
  label: string;
}

export interface SpravochnikArticle {
  slug: string;
  category: SpravochnikCategorySlug;
  seoTitle: string;
  seoDescription: string;
  h1: string;
  excerpt: string;
  author: string;
  authorRole: string;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  tldr: string[];
  diagram: {
    type: SpravochnikDiagramType;
    title: string;
    caption: string;
    alt: string;
  };
  sections: SpravochnikSection[];
  faq: SpravochnikFaqItem[];
  relatedStandards: string[];
  relatedFacets: SpravochnikRelatedFacet[];
  showCalculatorCta?: boolean;
}
