export default function SearchRetry({ retry }: { retry: () => void }) {
  return <div role="status" className="search-retry flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-base text-primary">
    <span>החיפוש בתוך הערכים לא נטען. מוצגות תוצאות חלקיות.</span>
    <button type="button" className="text-link underline underline-offset-4" onClick={retry}>
      ניסיון נוסף
    </button>
  </div>;
}
