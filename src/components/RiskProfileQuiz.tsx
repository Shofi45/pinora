import { useState } from "react";

type RiskProfile = "Konservatif" | "Moderat" | "Agresif";

type RiskProfileQuizProps = {
  onContinue: () => void;
};

const questions = [
  {
    question: "Berapa jangka waktu investasi yang Anda inginkan?",
    options: [
      "Kurang dari 1 tahun",
      "1 sampai 3 tahun",
      "3 sampai 5 tahun",
      "Lebih dari 5 tahun",
    ],
  },
  {
    question: "Apakah tujuan utama Anda dalam berinvestasi?",
    options: [
      "Keamanan dana investasi",
      "Keamanan dana dan pendapatan berkala",
      "Pendapatan dan pertumbuhan dana dalam jangka menengah",
      "Pendapatan dan pertumbuhan dana dalam jangka panjang",
    ],
  },
  {
    question: "Jenis nasabah manakah yang paling menggambarkan Anda?",
    options: [
      "Risk Averse: sangat menghindari risiko",
      "Risk Neutral: menerima risiko secara sedang",
      "Risk Taker: siap menerima risiko untuk potensi hasil lebih tinggi",
    ],
  },
  {
    question: "Bagaimana pandangan Anda mengenai kerugian investasi?",
    options: [
      "Saya tidak bersedia mengalami kerugian dari investasi",
      "Saya bersedia menerima sedikit fluktuasi investasi",
      "Saya dapat menerima fluktuasi sedang untuk hasil yang lebih optimal",
      "Saya siap menerima fluktuasi tinggi demi potensi keuntungan optimal",
    ],
  },
  {
    question: "Berapa besar pendapatan per bulan yang Anda alokasikan untuk investasi?",
    options: ["Kurang dari 10%", "10% sampai 25%", "Lebih dari 25%"],
  },
  {
    question: "Bagaimana tingkat pengalaman Anda dalam berinvestasi?",
    options: [
      "Belum pernah berinvestasi",
      "Memahami produk investasi secara umum",
      "Cukup berpengalaman dan memahami mekanisme produk",
    ],
  },
  {
    question: "Seberapa besar pemahaman Anda mengenai berbagai jenis produk investasi dan pengalamannya?",
    options: ["Sangat kurang", "Kurang", "Cukup", "Baik"],
  },
] as const;

const scoreForAnswer = (questionIndex: number, answerIndex: number) => {
  if (questionIndex === 2 || questionIndex === 4 || questionIndex === 5) {
    return [2, 5, 10][answerIndex] ?? 2;
  }
  return [2, 5, 10, 15][answerIndex] ?? 2;
};

export default function RiskProfileQuiz({ onContinue }: RiskProfileQuizProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => Array(questions.length).fill(null),
  );
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = answers.filter((answer) => answer !== null).length;
  const totalScore = answers.reduce(
    (total, answer, index) =>
      total + (answer === null ? 0 : scoreForAnswer(index, answer)),
    0,
  );

  const profile: RiskProfile =
    totalScore < 35
      ? "Konservatif"
      : totalScore <= 70
        ? "Moderat"
        : "Agresif";

  const profileDetails: Record<
    RiskProfile,
    { description: string; products: string; className: string }
  > = {
    Konservatif: {
      description:
        "Anda cenderung mengutamakan keamanan dana dan stabilitas. Pilih produk dengan risiko rendah dan pastikan jangka waktunya sesuai.",
      products: "Deposito berjangka, tabungan berjangka, atau Surat Berharga Negara.",
      className: "border-emerald-200 bg-emerald-50",
    },
    Moderat: {
      description:
        "Anda bersedia menerima risiko dan fluktuasi terbatas untuk memperoleh hasil yang lebih tinggi dalam jangka menengah.",
      products: "Deposito, obligasi/SBN, reksa dana pendapatan tetap, atau reksa dana campuran.",
      className: "border-sky-200 bg-sky-50",
    },
    Agresif: {
      description:
        "Anda memahami risiko dan siap menerima fluktuasi tinggi untuk mengejar potensi keuntungan optimal dalam jangka panjang.",
      products: "Reksa dana saham, obligasi jangka panjang, atau saham sesuai pengetahuan dan kemampuan.",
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

  return (
    <div className="risk-profile-quiz">
      {!submitted ? (
        <>
          <div className="mb-6 rounded-2xl border border-sky-100 bg-sky-50 px-5 py-4">
            <p className="text-sm font-bold text-[#064a91]">
              Jawab 7 pertanyaan untuk mengetahui profil risiko Anda.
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
                key={item.question}
              >
                <legend>
                  <span>{questionIndex + 1}</span>
                  {item.question}
                </legend>
                <div className="risk-profile-options">
                  {item.options.map((option, optionIndex) => (
                    <label
                      className={
                        answers[questionIndex] === optionIndex ? "selected" : ""
                      }
                      key={option}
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
