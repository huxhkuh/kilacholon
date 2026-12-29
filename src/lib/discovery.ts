export const explanationOptions = [
  { value: "all", label: "הכול" },
  { value: "stub", label: "בקצרה" },
  { value: "full", label: "בהרחבה" },
];

export const writerLinks = [
  { to: "/community", label: "קהילת הכותבים" },
  { to: "/edit?draft=1", label: "כתיבת ערך חדש" },
  { to: "/edit?draft=1&topic=1", label: "הצעת נושא לכתיבה" },
  { to: "/search?type=stub", label: "ערכים שמחכים להרחבה" },
  { to: "/search?type=topics", label: "נושאים שממתינים לכתיבה" },
  { to: "/writing-guide", label: "מדריך לכותבים" },
  { to: "/avatar", label: "עיצוב האווטאר" },
];

export const entryCountLabel = (count: number) =>
  count === 1 ? "ערך אחד" : `${count.toLocaleString("he-IL")} ערכים`;
