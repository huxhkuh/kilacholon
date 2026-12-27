import type { Category, Entry } from "@/data/content";
import { categoryArt, subjectArt } from "@/lib/subject-art";

type Subject = { category: Pick<Category, "slug"> } | { entry: Pick<Entry, "slug" | "category"> } | { art: "books" };

export default function TopicArt(props: Subject & { eager?: boolean }) {
  const name = "entry" in props ? subjectArt(props.entry)
    : "category" in props ? categoryArt(props.category.slug) : props.art;
  return <img src={`${import.meta.env.BASE_URL}subjects/${name}.webp`}
    alt="" width={name === "compound-coins" ? 720 : 512} height={name === "compound-coins" ? 369 : 341} decoding="async" loading={props.eager ? "eager" : "lazy"}
    className="subject-image block w-20 md:w-24 h-auto object-contain transition-transform" />;
}
