import type { RiskProfileQuestion } from "@/lib/types";

export const DEFAULT_RISK_PROFILE_QUESTIONS: RiskProfileQuestion[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    question: "Berapa jangka waktu investasi yang Anda inginkan?",
    options: ["<1 tahun", "1-2 tahun", "2-5 tahun", ">5 tahun"],
    scores: [2, 5, 10, 15],
    sort_order: 1,
    published: true,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    question: "Apakah tujuan Anda membeli produk investasi?",
    options: [
      "Keamanan dana investasi",
      "Pendapatan dan keamanan dana investasi",
      "Pendapatan dan pertumbuhan dalam jangka menengah",
      "Pendapatan dan pertumbuhan dalam jangka panjang",
    ],
    scores: [2, 5, 10, 15],
    sort_order: 2,
    published: true,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    question:
      "Jenis nasabah manakah di bawah ini yang sesuai dengan toleransi risiko Anda?",
    options: [
      "Risk Averse — tidak sanggup menanggung risiko penurunan nilai investasi.",
      "Risk Neutral — sanggup mengambil risiko sedang/moderat dengan tetap hati-hati dalam memilih instrumen.",
      "Risk Taker — sanggup menerima risiko lebih tinggi dengan harapan memperoleh hasil investasi lebih tinggi.",
    ],
    scores: [2, 5, 10],
    sort_order: 3,
    published: true,
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    question:
      "Bagaimana pandangan Anda mengenai kemungkinan Anda kehilangan sebagian dari pokok investasi Anda?",
    options: [
      "Saya tidak bersedia mengalami kerugian dari investasi saya.",
      "Saya bersedia menerima sedikit fluktuasi investasi saya karena saya melakukan untuk jangka panjang",
      "Saya bersedia mengambil lebih banyak risiko untuk mendapatkan keuntungan yang optimal",
    ],
    scores: [2, 5, 10],
    sort_order: 4,
    published: true,
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    question:
      "Berapa besar pendapatan per bulan Anda yang ingin diinvestasikan pada produk investasi?",
    options: ["<10%", "10-25%", "26-75%", ">75%"],
    scores: [2, 5, 10, 15],
    sort_order: 5,
    published: true,
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    question: "Bagaimanakah pengetahuan Anda mengenai produk investasi?",
    options: [
      "Saya mengetahui namun hanya terbatas bahwa produk investasi berbeda dengan deposito berjangka dan di dalamnya mengandung risiko penurunan nilai investasi",
      "Saya cukup memahami mekanisme kerja produk investasi yang saya pilih dengan baik dan mengetahui perbedaan dari masing-masing jenis investasi",
      "Saya sangat memahami mekanisme kerja produk investasi, jenis-jenis produk investasi, serta telah memiliki pengalaman dalam berinvestasi",
    ],
    scores: [2, 5, 10],
    sort_order: 6,
    published: true,
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    question:
      "Seberapa besar pemahaman Anda mengenai produk investasi yang Anda miliki?",
    options: ["Sangat kurang", "Kurang", "Cukup", "Baik"],
    scores: [2, 5, 10, 15],
    sort_order: 7,
    published: true,
  },
];
