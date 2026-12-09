import { useEffect, useState } from "react";
import { useRiskProfileQuestions } from "@/hooks/useRiskProfileQuestions";
import { supabase } from "@/lib/supabase";
import { DEFAULT_RISK_PROFILE_QUESTIONS } from "@/lib/risk-profile";

type RiskProfile = "Konservatif" | "Moderat" | "Agresif";

type RiskProfileQuizProps = {
  onContinue: () => void;
};

export default function RiskProfileQuiz({ onContinue }: RiskProfileQuizProps) {
  const { questions: storedQuestions, loading, error } =
    useRiskProfileQuestions();
  const questions = supabase && !error
    ? storedQuestions
    : DEFAULT_RISK_PROFILE_QUESTIONS;
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const minPossibleScore = questions.reduce(
    (total, question) => total + Math.min(...question.scores),
    0,
  );
  const maxPossibleScore = questions.reduce(
    (total, question) => total + Math.max(...question.scores),
    0,
  );

  useEffect(() => {
    setAnswers(Array(questions.length).fill(null));
    setSubmitted(false);
  }, [questions]);

  const answeredCount = answers.filter((answer) => answer !== null).length;
  const totalScore = answers.reduce<number>(
    (total, answer, index) =>
      total + (answer === null ? 0 : (questions[index]?.scores[answer] ?? 0)),
    0,
  );
  const normalizedScore =
    maxPossibleScore > minPossibleScore
      ? 14 +
        ((totalScore - minPossibleScore) /
          (maxPossibleScore - minPossibleScore)) *
          76
      : 14;

  const profile: RiskProfile =
    normalizedScore < 35
      ? "Konservatif"
      : normalizedScore <= 70
        ? "Moderat"
        : "Agresif";

  const profileDetails: Record<
    RiskProfile,
    { description: string; products: string; className: string }
  > = {
    Konservatif: {
      description:
        "Nasabah dengan profil risiko konservatif masih tetap mementingkan keutuhan nilai pokok investasi, tetapi mulai bersedia menerima fluktuasi investasi dalam jangka pendek untuk mendapatkan hasil yang lebih baik dari deposito berjangka.",
      products: "Reksa Dana pasar uang dan/atau Surat Berharga Negara (penawaran perdana).",
      className: "border-emerald-200 bg-emerald-50",
    },
    Moderat: {
      description:
        "Nasabah dengan profil risiko moderat bersedia menerima risiko moderat dengan hasil investasi yang lebih tinggi, meskipun mengandung risiko dan fluktuasi atas nilai investasinya.",
      products: "Reksa Dana pendapatan tetap, Surat Berharga Negara (pasar sekunder), dan/atau Reksa Dana campuran.",
      className: "border-sky-200 bg-sky-50",
    },
    Agresif: {
      description:
        "Nasabah dengan profil risiko agresif bersedia mengambil risiko tinggi untuk mendapatkan keuntungan optimal. Nasabah memahami risiko pergerakan nilai investasi dan imbal hasil serta merasa nyaman dengan tingkat fluktuasi tinggi.",
      products: "Reksa Dana saham dan/atau valuta asing.",
      className: "border-amber-200 bg-amber-50",
    },
  };

  const selectAnswer = (questionIndex: number, answerIndex: number) => {
    setAnswers((current) =>
      current.map((answer, index) =>
        index === questionIndex ? answerIndex : answer,
      ),
    );
  };

  const resetQuiz = () => {
    setAnswers(Array(questions.length).fill(null));
    setSubmitted(false);
  };

  if (loading) {
    return <div className="risk-profile-quiz" role="status">Memuat simulasi profil risiko…</div>;
  }
  if (!questions.length) {
    return <div className="risk-profile-quiz" role="status">Simulasi profil risiko belum tersedia.</div>;
  }

  return (
    <div className="risk-profile-quiz">
      {!submitted ? (
        <>
          {error && (
            <div className="admin-error" role="alert">
              Gagal memuat pertanyaan terbaru. Simulasi bawaan ditampilkan sementara.
            </div>
          )}
          <div className="mb-6 rounded-2xl border border-sky-100 bg-sky-50 px-5 py-4">
            <p className="text-sm font-bold text-[#064a91]">
              Jawab {questions.length} pertanyaan untuk mengetahui profil risiko Anda.
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Tidak ada jawaban benar atau salah. Jawab sesuai kondisi dan
              tujuan keuangan Anda saat ini.
            </p>
          </div>

          <div className="risk-profile-progress">
            <span>
              Terjawab {answeredCount} dari {questions.length}
            </span>
            <i
              style={{
                width: `${(answeredCount / questions.length) * 100}%`,
              }}
            />
          </div>

          <div className="grid gap-5">
            {questions.map((item, questionIndex) => (
              <fieldset
                className="risk-profile-question"
                key={item.id}
              >
                <legend>
                  <span>{questionIndex + 1}</span>
                  {item.question}
                </legend>
                <div className="risk-profile-options">
                  {                  item.options.map((option, optionIndex) => (
                    <label
                      className={
                        answers[questionIndex] === optionIndex ? "selected" : ""
                      }
                      key={`${item.id}-${optionIndex}`}
                    >
                      <input
                        checked={answers[questionIndex] === optionIndex}
                        name={`risk-question-${questionIndex}`}
                        onChange={() =>
                          selectAnswer(questionIndex, optionIndex)
                        }
                        type="radio"
                      />
                      <span>{option}</span>
                      <b>{["A", "B", "C", "D"][optionIndex]}</b>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <button
            className="risk-profile-submit"
            disabled={answeredCount !== questions.length}
            onClick={() => setSubmitted(true)}
            type="button"
          >
            Lihat hasil profil risiko
          </button>
        </>
      ) : (
        <div className="risk-profile-result">
          <div
            className={`risk-profile-result-card ${profileDetails[profile].className}`}
          >
            <span>Skor total Anda</span>
            <strong>{totalScore}</strong>
            <p>Profil risiko: <b>{profile}</b></p>
          </div>
          <h3>Profil Risiko {profile}</h3>
          <p>{profileDetails[profile].description}</p>
          <div className="risk-profile-products">
            <b>Produk yang dapat dipelajari:</b>
            <span>{profileDetails[profile].products}</span>
          </div>
          <div className="risk-profile-result-actions">
            <button onClick={resetQuiz} type="button">
              Isi ulang
            </button>
            <button onClick={onContinue} type="button">
              Lanjut ke pengenalan produk
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
