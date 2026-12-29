export default function Wordmark() {
  return (
    <>
      <span className="sr-only">מיכלכלה</span>
      <svg className="wordmark" viewBox="120 143 1292 296" width="1292" height="296" aria-hidden="true" focusable="false">
        <use href={import.meta.env.BASE_URL + "michlchala.svg#wordmark"} />
      </svg>
    </>
  );
}
