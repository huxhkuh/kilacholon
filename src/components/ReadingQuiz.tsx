import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, ListChecks, RotateCcw, X } from "lucide-react";
import { readingQuizzes, type ReadingQuestion } from "../data/reading-quiz";
import "./reading-quiz.css";

export default function ReadingQuiz({ slug }: { slug: string }) {
  if (!Object.prototype.hasOwnProperty.call(readingQuizzes, slug)) return null;
  return <Quiz key={slug} questions={readingQuizzes[slug]} />;
}

function Quiz({ questions }: { questions: ReadingQuestion[] }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(index);
  useLayoutEffect(() => {
    if (previousStep.current === index) return;
    previousStep.current = index;
    heading.current?.focus();
  }, [index]);
  const id = useId();
  const total = questions.length;
  const question = questions[index];
  const answer = answers[index];
  const answered = answer !== undefined;
  const score = answers.filter((choice, i) => questions[i][2] === choice).length;

  function advance() {
    if (question) setIndex(index + 1);
    else {
      setAnswers([]);
      setIndex(0);
    }
  }

  return <details className="reading-quiz" dir="rtl" id="quiz">
    <summary>
      <ListChecks aria-hidden="true" />
      <strong>בוחן קצר</strong>
      <span>{total === 2 ? "שתי שאלות" : "שלוש שאלות"}</span>
      <ChevronDown aria-hidden="true" />
    </summary>
    <div className="rq-body">
      <h3 ref={heading} tabIndex={-1} id={id}>
        {question ? <>
          <span>שאלה {index + 1} מתוך {total}</span>
          {question[0]}
        </> : <>עניתם נכון על {score} מתוך {total} שאלות</>}
      </h3>
      {question && <>
        <div className="rq-choices" role="group" aria-labelledby={id}>
          {question[1].map((choice, i) => {
            const correct = answered && i === question[2];
            const wrong = i === answer && !correct;
            return <button key={i} type="button"
              className={correct ? "rq-correct" : wrong ? "rq-wrong" : ""}
              aria-disabled={answered} tabIndex={answered && i !== answer ? -1 : 0}
              onClick={() => { if (!answered) setAnswers([...answers, i]); }}>
              <span aria-hidden="true">{correct ? <Check /> : wrong ? <X /> : "אבג"[i]}</span>
              <bdi>{choice}</bdi>
            </button>;
          })}
        </div>
        <div role="status" aria-atomic="true">
          {answered && <p><strong>{answer === question[2] ? "נכון." :
            <>התשובה הנכונה היא <bdi>{question[1][question[2]]}</bdi>.</>}</strong> {question[3]} <a className="underline underline-offset-4" href="#sources">למקורות הערך</a></p>}
        </div>
      </>}
      {(answered || !question) && <button type="button" className="rq-action" onClick={advance}>
        {question ? <>{index + 1 === total ? "לתוצאה" : "לשאלה הבאה"} <ArrowLeft aria-hidden="true" /></> :
          <>לניסיון נוסף <RotateCcw aria-hidden="true" /></>}
      </button>}
    </div>
  </details>;
}
