import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { useRiskProfileQuestions } from "@/hooks/useRiskProfileQuestions";
import { supabase } from "@/lib/supabase";
import type { RiskProfileQuestion } from "@/lib/types";

type Draft = Omit<RiskProfileQuestion, "id"> & { id: string | null };

const blank = (sortOrder: number): Draft => ({
  id: null,
  question: "",
  options: ["", "", "", ""],
  scores: [2, 5, 10, 15],
  sort_order: sortOrder,
  published: true,
});

export function RiskProfileQuizManager() {
  const { questions, loading, error, reload } = useRiskProfileQuestions(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !draft) return;

    const question = draft.question.trim();
    const options = draft.options.map((option) => option.trim());
    if (!question || options.length < 2 || options.length > 4 || options.some((option) => !option)) {
      setMessage({
        ok: false,
        text: "Isi pertanyaan dan 2–4 pilihan jawaban sebelum menyimpan.",
      });
      return;
    }
    if (
      draft.scores.length !== options.length ||
      draft.scores.some((score) => !Number.isInteger(score) || score < 0 || score > 100)
    ) {
      setMessage({
        ok: false,
        text: "Skor setiap pilihan harus berupa bilangan bulat 0–100.",
      });
      return;
    }

    setSaving(true);
    const payload = {
      question,
      options,
      scores: draft.scores,
      sort_order: Math.max(1, Number(draft.sort_order) || 1),
      published: draft.published,
      updated_at: new Date().toISOString(),
    };
    const result = draft.id
      ? await supabase
          .from("risk_profile_questions")
          .update(payload)
          .eq("id", draft.id)
      : await supabase.from("risk_profile_questions").insert(payload);
    setSaving(false);

    if (result.error) {
      setMessage({ ok: false, text: result.error.message });
      return;
    }

    setMessage({ ok: true, text: "Pertanyaan profil risiko tersimpan." });
    setDraft(null);
    await reload();
  };

  const remove = async (id: string) => {
    if (!supabase || !window.confirm("Hapus pertanyaan profil risiko ini?")) {
      return;
    }
    const { error: deleteError } = await supabase
      .from("risk_profile_questions")
      .delete()
      .eq("id", id);
    if (deleteError) {
      setMessage({ ok: false, text: deleteError.message });
      return;
    }
    setMessage({ ok: true, text: "Pertanyaan profil risiko dihapus." });
    await reload();
  };

  const updateOption = (
    index: number,
    field: "option" | "score",
    value: string,
  ) => {
    setDraft((current) => {
      if (!current) return current;
      if (field === "option") {
        return {
          ...current,
          options: current.options.map((option, i) =>
            i === index ? value : option,
          ),
        };
      }
      return {
        ...current,
        scores: current.scores.map((score, i) =>
          i === index ? Number(value) : score,
        ),
      };
    });
  };

  return (
    <section className="quiz-admin-builtin">
      <div className="admin-toolbar">
        <div>
          <h4>Simulasi Profil Risiko</h4>
          <p className="admin-muted">
            Kelola pertanyaan, pilihan, skor, dan status publikasi. Hasil
            profil dihitung dari skor setiap pilihan.
          </p>
        </div>
        <Button
          disabled={!supabase || Boolean(draft) || loading}
          onClick={() =>
            setDraft(
              blank(
                (questions.at(-1)?.sort_order ?? 0) + 1,
              ),
            )
          }
        >
          + Pertanyaan
        </Button>
      </div>

      {!supabase && (
        <div className="admin-error">
          Supabase belum dikonfigurasi. Data tidak dapat dikelola.
        </div>
      )}
      {error && <div className="admin-error">Gagal memuat kuis: {error}</div>}
      {message && (
        <div className={message.ok ? "admin-ok" : "admin-error"}>
          {message.text}
        </div>
      )}

      {draft && (
        <form className="admin-form" onSubmit={save}>
          <h5>{draft.id ? "Ubah pertanyaan" : "Pertanyaan baru"}</h5>
          <label>
            Pertanyaan
            <textarea
              required
              rows={3}
              maxLength={500}
              value={draft.question}
              onChange={(event) =>
                setDraft({ ...draft, question: event.target.value })
              }
            />
          </label>
          <div className="quiz-admin-risk-options">
            {draft.options.map((option, index) => (
              <div className="quiz-admin-risk-option" key={index}>
                <label>
                  Pilihan {String.fromCharCode(65 + index)}
                  <input
                    required
                    maxLength={250}
                    value={option}
                    onChange={(event) =>
                      updateOption(index, "option", event.target.value)
                    }
                  />
                </label>
                <label>
                  Skor
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    required
                    value={draft.scores[index]}
                    onChange={(event) =>
                      updateOption(index, "score", event.target.value)
                    }
                  />
                </label>
                {draft.options.length > 2 && (
                  <button
                    className="danger"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        options: draft.options.filter((_, i) => i !== index),
                        scores: draft.scores.filter((_, i) => i !== index),
                      })
                    }
                    type="button"
                  >
                    Hapus pilihan
                  </button>
                )}
              </div>
            ))}
          </div>
          {draft.options.length < 4 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setDraft({
                  ...draft,
                  options: [...draft.options, ""],
                  scores: [
                    ...draft.scores,
                    [2, 5, 10, 15][draft.scores.length] ?? 15,
                  ],
                })
              }
            >
              + Pilihan
            </Button>
          )}
          <div className="form-row">
            <label>
              Urutan
              <input
                type="number"
                min={1}
                value={draft.sort_order}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    sort_order: Number(event.target.value),
                  })
                }
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(event) =>
                  setDraft({ ...draft, published: event.target.checked })
                }
              />
              Terbitkan pertanyaan
            </label>
          </div>
          <div className="form-actions">
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setDraft(null)}
              type="button"
            >
              Batal
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="lesson-empty">Memuat pertanyaan…</p>
      ) : questions.length ? (
        <div className="quiz-admin-list">
          {questions.map((item) => (
            <article className="quiz-admin-item" key={item.id}>
              <div>
                <span className="quiz-admin-number">
                  {String(item.sort_order).padStart(2, "0")}
                </span>
                <div>
                  <b>{item.question}</b>
                  <small>
                    {item.options.length} pilihan ·{" "}
                    {item.published ? "Terbit" : "Draf"}
                  </small>
                  <ul>
                    {item.options.map((option, index) => (
                      <li key={`${item.id}-${index}`}>
                        {option} <span>({item.scores[index]} poin)</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="actions">
                <button
                  onClick={() =>
                    setDraft({
                      ...item,
                      options: [...item.options],
                      scores: [...item.scores],
                    })
                  }
                  type="button"
                >
                  Ubah
                </button>
                <button
                  className="danger"
                  onClick={() => void remove(item.id)}
                  type="button"
                >
                  Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="quiz-admin-empty">
          Belum ada pertanyaan profil risiko.
        </div>
      )}
    </section>
  );
}
