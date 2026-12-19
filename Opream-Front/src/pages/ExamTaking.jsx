import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Bookmark, Box, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, CloudUpload, LockKeyhole, ShieldCheck, XCircle } from "lucide-react";
import { useI18n } from "../useI18n";
import ConfirmModal from "../Component/ConfirmModal";
import { EXAMS, QUESTIONS } from "../data/staticData";
import { loadState, saveState } from "../data/localStore";

const STORAGE_KEY = (id) => `opream_exam_${id}`;

function loadSaved(id) {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY(id)) || "null");
  } catch {
    return null;
  }
}

function formatTime(total) {
  const minutes = Math.floor(total / 60).toString().padStart(2, "0");
  const seconds = (total % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export default function ExamTaking() {
  const { id } = useParams();
  const exam = EXAMS.find((item) => String(item.id) === id);
  if (!exam) return <div className="mx-auto max-w-xl p-10 text-center text-sm text-slate-500">Exam not found.</div>;
  return <ExamRunner key={id} exam={exam} />;
}

function ExamRunner({ exam }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const isAr = language === "ar";
  const questions = (exam.questionIds || [])
    .map((id) => QUESTIONS.find((item) => item.id === id))
    .filter(Boolean)
    .map((item) => ({ ...item, options: item.options.map((text, index) => ({ id: index, text })) }));

  const [initial] = useState(() => loadSaved(id));
  const [index, setIndex] = useState(initial?.index ?? 0);
  const [answers, setAnswers] = useState(initial?.answers ?? exam.answers ?? {});
  const [marked, setMarked] = useState(initial?.marked ?? []);
  const [remaining, setRemaining] = useState(initial?.remaining ?? (exam.duration || 45) * 60);
  const [phase, setPhase] = useState(initial?.phase ?? "taking");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (phase === "taking" || phase === "confirm") {
      sessionStorage.setItem(STORAGE_KEY(id), JSON.stringify({ index, answers, marked, remaining, phase }));
    }
  }, [id, index, answers, marked, remaining, phase]);

  useEffect(() => {
    if (phase !== "taking") return undefined;
    const timer = window.setInterval(() => {
      setRemaining((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const question = questions[index];
  const totalPoints = questions.reduce((sum, item) => sum + item.points, 0);
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length ? Math.round(((index + 1) / questions.length) * 100) : 0;
  const score = result?.score ?? 0;
  const pass = Boolean(result?.passed);
  const earnedPoints = result?.earnedPoints ?? 0;
  const correctCount = result?.correctCount ?? 0;
  const wrongAnswers = result
    ? questions.filter((item) => result.correctAnswers?.[item.id] !== Number(answers[item.id]))
    : [];

  function finishExam() {
    const source = QUESTIONS.filter((item) => (exam.questionIds || questions.map((q) => q.id)).includes(item.id));
    const activeQuestions = source.length ? source : QUESTIONS;
    const totalPoints = activeQuestions.reduce((sum, item) => sum + item.points, 0);
    const earnedPoints = activeQuestions.reduce((sum, item) => sum + (Number(answers[item.id]) === item.correctIndex ? item.points : 0), 0);
    const correctCount = activeQuestions.filter((item) => Number(answers[item.id]) === item.correctIndex).length;
    const computedScore = totalPoints ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const data = {
      examId: Number(id),
      score: computedScore,
      correctCount,
      earnedPoints,
      totalPoints,
      answeredCount: Object.keys(answers).length,
      passed: computedScore >= 60,
      answers,
      correctAnswers: Object.fromEntries(activeQuestions.map((item) => [item.id, item.correctIndex])),
      submittedAt: new Date().toISOString(),
    };
    const state = loadState();
    state.examResults = { ...state.examResults, [id]: data };
    saveState(state);
    setResult(data);
    sessionStorage.removeItem(STORAGE_KEY(id));
    setPhase("submitted");
  }

  function choose(optionIndex) {
    setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }));
  }

  function toggleMark() {
    setMarked((previous) => (previous.includes(index) ? previous.filter((item) => item !== index) : [...previous, index]));
  }

  if (phase === "submitted") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center gap-6 rounded-2xl border-2 border-teal-700 bg-white p-10 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">{t("submittedSuccessfully")}</h1>
        <span className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-teal-700 text-teal-700"><Check size={52} strokeWidth={2.5} /></span>
        <button type="button" onClick={() => setPhase("result")} className="rounded-lg bg-blue-700 px-8 py-3 text-sm font-semibold text-white hover:bg-blue-800">
          {t("results")}
        </button>
      </div>
    );
  }

  if (phase === "result" || phase === "passed") {
    const outcome = phase === "passed";
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center gap-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        {outcome ? (
          <>
            <h1 className={`text-xl font-medium ${pass ? "text-slate-700" : "text-rose-700"}`}>{pass ? t("passed") : t("failed")}</h1>
            <span className={`flex h-20 w-20 items-center justify-center rounded-full border-4 ${pass ? "border-blue-700 text-blue-700" : "border-rose-700 text-rose-700"}`}>
              {pass ? <CheckCircle2 size={48} /> : <XCircle size={48} />}
            </span>
            <p className="text-4xl font-bold text-slate-900">{score}%</p>
            <p className="text-sm text-slate-500">{t("correctAnswers")}: {correctCount} / {questions.length}</p>
          </>
        ) : (
          <>
            <div className="relative flex h-52 w-52 items-center justify-center rounded-full border-4 border-blue-700">
              <div className="text-center">
                <p className="text-base text-slate-700">{t("score")}</p>
                <p className="text-4xl font-bold text-blue-700">{score}%</p>
              </div>
              <span className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(#1d4ed8 ${score}%, transparent ${score}% 100%)`, maskImage: "radial-gradient(transparent 62%, black 63%)", WebkitMaskImage: "radial-gradient(transparent 62%, black 63%)" }} />
            </div>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-slate-600">
              <span><strong className="text-slate-900">{t("answered")}:</strong> {result?.answeredCount ?? answeredCount} / {questions.length}</span>
              <span><strong className="text-slate-900">{t("correctAnswers")}:</strong> {correctCount}</span>
              <span><strong className="text-slate-900">{t("earnedPoints")}:</strong> {earnedPoints} / {totalPoints}</span>
              <span>{t("passMark")}</span>
            </div>
            {wrongAnswers.length > 0 && (
              <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-start">
                <p className="mb-3 text-xs font-bold text-slate-800">{t("reviewAnswers")}</p>
                <div className="space-y-2">
                  {wrongAnswers.slice(0, 5).map((item) => {
                    const correctIndex = result.correctAnswers?.[item.id];
                    return (
                      <div key={item.id} className="grid gap-1 border-b border-slate-200 pb-2 text-[11px] last:border-0 sm:grid-cols-3">
                        <span className="font-semibold text-slate-800">Q{item.id}</span>
                        <span className="text-rose-700">{t("yourAnswer")}: {answers[item.id] !== undefined ? item.options[answers[item.id]]?.text || answers[item.id] : t("noAnswer")}</span>
                        <span className="text-teal-700">{t("correctAnswer")}: {item.options[correctIndex]?.text || ""}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
        <button type="button" onClick={() => (outcome ? navigate("/exams") : setPhase("passed"))} className="rounded-lg bg-blue-700 px-8 py-3 text-sm font-semibold text-white hover:bg-blue-800">
          {t("backToMyExam")}
        </button>
      </div>
    );
  }

  if (!question) return <div className="mx-auto max-w-xl p-10 text-center text-sm text-slate-500">No questions available for this exam.</div>;

  return (
    <div dir={isAr ? "rtl" : "ltr"} className="mx-auto w-full max-w-6xl space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm max-md:sticky max-md:top-0 max-md:z-10 md:flex md:flex-wrap md:justify-between md:gap-4 md:px-5 md:py-4">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white md:h-12 md:w-12"><Box size={22} /></span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{t("examPortal")}</p>
            <p className="truncate text-sm text-slate-700">{exam.subtitle || t("internshipFrontend")}</p>
          </div>
          <span className="hidden rounded-full bg-teal-100 px-4 py-1.5 text-xs font-semibold text-teal-800 sm:inline">{t("proctoredSession")}</span>
        </div>
        <div className="contents md:flex md:flex-wrap md:items-center md:gap-5">
          <div className="min-w-[140px] max-md:order-2 max-md:col-span-2">
            <p className="mb-1 text-xs font-bold text-slate-800">{t("examQuestion")} {index + 1} {t("of")} {questions.length}</p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100"><div className="h-full rounded-full bg-blue-700 transition-all" style={{ width: `${progress}%` }} /></div>
            <p className="mt-1 text-[10px] text-slate-500">{progress}% · {t("totalPoints")}: {totalPoints}</p>
          </div>
          <span className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold max-md:order-1 ${remaining <= 60 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-blue-100 bg-blue-50 text-blue-800"}`} role="timer">
            <Clock3 size={14} /> <span className="max-sm:hidden">{t("timeRemaining")}:</span> <span className="tabular-nums">{formatTime(remaining)}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <span className="me-2 text-[11px] font-semibold text-slate-500 max-md:w-full">{t("questionPalette")}:</span>
        <div className="no-scrollbar -mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 py-0.5 max-md:w-full md:flex-wrap md:overflow-visible">
        {questions.map((item, i) => {
          const isCurrent = i === index;
          const isMarked = marked.includes(i);
          const isAnswered = answers[item.id] !== undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(i)}
              title={`${t("examQuestion")} ${i + 1}${isMarked ? ` · ${t("markedCount")}` : ""}`}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition md:h-8 md:w-8 md:text-[11px] ${
                isCurrent
                  ? "bg-blue-700 text-white"
                  : isMarked
                  ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300"
                  : isAnswered
                  ? "bg-teal-100 text-teal-800"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
        </div>
        <span className="flex items-center gap-3 text-[10px] text-slate-500 md:ms-auto">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-500" />{t("answered")}: {answeredCount}</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" />{t("markedCount")}: {marked.length}</span>
        </span>
      </div>

      <article className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4 sm:items-center sm:p-5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">{t("multipleChoice")}</span>
            <span className="text-xs text-slate-500">{t("weight")} {question.points} {t("points")}</span>
          </div>
          <button type="button" onClick={toggleMark} className={`flex shrink-0 items-center gap-2 text-xs font-semibold ${marked.includes(index) ? "text-blue-700" : "text-slate-500 hover:text-slate-800"}`}>
            <Bookmark size={15} fill={marked.includes(index) ? "currentColor" : "none"} />
            {marked.includes(index) ? t("markedForReview") : t("markForReview")}
          </button>
        </div>

        <div className="p-4 sm:p-8">
          <p className="mb-2 text-xs text-slate-500">{t("examQuestion")} {index + 1}</p>
          <h2 className="mb-5 text-base font-semibold leading-7 text-slate-900 sm:mb-7 sm:text-lg sm:leading-8">{question.text}</h2>
          <div className="space-y-3">
            {question.options.map((option, optionIndex) => {
              const chosen = answers[question.id] === optionIndex;
              return (
                <button key={option.id} type="button" onClick={() => choose(optionIndex)} className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-start text-sm transition sm:px-5 sm:py-4 ${chosen ? "border-blue-500 bg-blue-50 text-slate-900" : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50"}`}>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${chosen ? "border-blue-700 bg-blue-700" : "border-slate-400"}`}>
                    {chosen && <span className="h-2 w-2 rounded-full bg-white" />}
                  </span>
                  <span className="flex-1 font-medium">{String.fromCharCode(65 + optionIndex)}. {option.text}</span>
                  {chosen && <span className="text-xs font-semibold text-blue-700">{t("selected")}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 text-xs text-slate-600">
          <span className="flex items-center gap-2"><CloudUpload size={14} /> {t("answerSaved")}</span>
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-teal-600" /> {t("onlineProctored")}</span>
        </div>
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 max-md:hidden">
        <button type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
          {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />} {t("previousQuestion")}
        </button>
        <div className="flex gap-3">
          <button type="button" disabled={index === questions.length - 1} onClick={() => setIndex((value) => value + 1)} className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
            {t("nextQuestion")} {isAr ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
          <button type="button" onClick={() => (remaining === 0 ? finishExam() : setPhase("confirm"))} className="flex items-center gap-2 rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800">
            <ShieldCheck size={16} /> {t("submitExam")}
          </button>
        </div>
      </div>

      {/* Phone: this bar replaces the app's bottom tabs while the exam is running. */}
      <div role="toolbar" aria-label={t("examQuestion")} className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(15,23,42,0.08)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-xl items-stretch gap-2">
          <button type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)} aria-label={t("previousQuestion")} className="flex h-12 min-w-[3.25rem] shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
            {isAr ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
          <button type="button" disabled={index === questions.length - 1} onClick={() => setIndex((value) => value + 1)} className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
            <span className="truncate">{t("nextQuestion")}</span> {isAr ? <ChevronLeft size={18} className="shrink-0" /> : <ChevronRight size={18} className="shrink-0" />}
          </button>
          <button type="button" onClick={() => (remaining === 0 ? finishExam() : setPhase("confirm"))} className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white">
            <ShieldCheck size={16} className="shrink-0" /> <span className="truncate">{t("submitExam")}</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        centered
        open={phase === "confirm"}
        title={t("submitAssessment")}
        body={t("submitExamConfirm")}
        confirmLabel={t("confirmAndSubmit")}
        onCancel={() => setPhase("taking")}
        onConfirm={finishExam}
      >
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3 text-sm">
          <span><strong className="text-slate-900">{t("answered")}:</strong> {answeredCount} / {questions.length}</span>
          <span className="flex items-center gap-2 font-semibold text-blue-800"><LockKeyhole size={14} /> {t("timeRemaining")}: <strong>{formatTime(remaining)}</strong></span>
        </div>
      </ConfirmModal>
    </div>
  );
}
