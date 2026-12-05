"""Make an English copy of cluster_df.

Two kinds of columns, two strategies:
  * categorical columns (epoca, organo_juris, materia, tipo_asunto, ...) -> fixed hand-written
    dictionaries, so every value is translated exactly and the same way every time.
  * free text (rubro, label, optionally texto) -> machine translation, done once per UNIQUE
    string and cached on disk, so re-runs and crashes never re-translate anything.

Use from the notebook:
    from translate_cluster_df import translate_cluster_df
    cluster_df_en = translate_cluster_df(cluster_df)                   # Google via deep_translator
    cluster_df_en = translate_cluster_df(cluster_df, backend="opus")   # local Helsinki-NLP model

Or from the command line (translates data/json_input/tesis.json -> tesis_en.json):
    uv run python src/translate_cluster_df.py --backend google

Backends:
  google  deep_translator.GoogleTranslator (already installed). Free but unofficial and
          rate-limited: if it starts failing, just re-run later; the cache keeps finished work.
  opus    Helsinki-NLP/opus-mt-es-en, runs locally, no limits. Needs:
              uv add transformers torch sentencepiece
"""

from __future__ import annotations

import argparse
import json
import re
import time
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / "data" / "translations"

# ---------------------------------------------------------------------------------------------
# 1. Categorical columns: hand-written dictionaries
# ---------------------------------------------------------------------------------------------
EPOCA_EN = {
    "Décima Época": "Tenth Epoch",
    "Undécima Época": "Eleventh Epoch",
    "Duodécima Época": "Twelfth Epoch",
}

INSTANCIA_EN = {
    "Suprema Corte de Justicia de la Nación": "Supreme Court of Justice",
}

ORGANO_JURIS_EN = {
    "Pleno": "Full Court",
    "Primera Sala": "First Chamber",
    "Segunda Sala": "Second Chamber",
}

TIPO_TESIS_EN = {
    "Jurisprudencia": "Binding precedent",
    "Aislada": "Isolated thesis",
}

MATERIA_EN = {
    "Constitucional": "Constitutional",
    "Administrativa": "Administrative",
    "Común": "Common (amparo procedure)",
    "Civil": "Civil",
    "Penal": "Criminal",
    "Laboral": "Labor",
}

# keys are normalized (lowercase, single spaces): see _norm()
TIPO_ASUNTO_EN = {
    "amparo en revisión": "amparo under review",
    "amparo directo en revisión": "direct amparo under review",
    "amparo directo": "direct amparo",
    "contradicción de tesis": "contradiction of theses",
    "contradicción de criterios": "contradiction of criteria",
    "acción de inconstitucionalidad": "action of unconstitutionality",
    "acciones de inconstitucionalidad acumuladas": "joined actions of unconstitutionality",
    "controversia constitucional": "constitutional controversy",
    "recurso de reclamación": "appeal for reconsideration (reclamación)",
    "reclamación": "reconsideration (reclamación)",
    "recurso de inconformidad": "objection appeal (inconformidad)",
    "inconformidad": "objection (inconformidad)",
    "recurso de inconformidad previsto en la fracción i del artículo 201 de la ley de amparo": "objection appeal under Art. 201, section I, Amparo Law",
    "recurso de inconformidad previsto en la fracción iv del artículo 201 de la ley de amparo": "objection appeal under Art. 201, section IV, Amparo Law",
    "recurso de inconformidad previsto en las fracciones i a iii del artículo 201 de la ley de amparo": "objection appeal under Art. 201, sections I-III, Amparo Law",
    "conflicto competencial": "jurisdictional conflict",
    "competencia": "jurisdiction",
    "queja": "complaint (queja)",
    "recurso de queja": "complaint appeal (queja)",
    "incidente de inejecución de sentencia": "incident of non-enforcement of judgment",
    "incidente de inejecución": "incident of non-enforcement",
    "incidente de cumplimiento sustituto": "incident of substitute compliance",
    "incidente de liquidación de intereses": "incident of interest calculation",
    "incidente de suspensión (revisión)": "suspension incident (review)",
    "recurso de revisión en incidente de suspensión": "review appeal in suspension incident",
    "revisión en incidente de suspensión": "review in suspension incident",
    "revisión administrativa": "administrative review",
    "varios": "miscellaneous",
    "solicitud de sustitución de jurisprudencia": "request to replace binding precedent",
    "solicitud de modificación de jurisprudencia": "request to modify binding precedent",
    "aclaración de tesis jurisprudencial": "clarification of binding thesis",
    "solicitud de ejercicio de la facultad de atracción": "request to exercise the power of attraction",
    "facultad de atracción": "power of attraction",
    "impedimento": "recusal (impedimento)",
    "reconocimiento de inocencia": "recognition of innocence",
    "denuncia de incumplimiento": "report of non-compliance",
    "conflicto de trabajo": "labor dispute",
    "conflictos de trabajo acumulados": "joined labor disputes",
    "apelación": "appeal",
    "recurso de apelación": "appeal",
    "repetición del acto reclamado": "repetition of the challenged act",
    "solicitud de aclaración de jurisprudencia": "request to clarify binding precedent",
    "solicitud de reasunción de competencia": "request to reassume jurisdiction",
    "sustitución de jurisprudencia": "replacement of binding precedent",
    "consulta a trámite prevista en el párrafo segundo de la fracción ii del artículo 14 de la ley orgánica del poder judicial de la federación": "procedural consultation under Art. 14, section II, Organic Law of the Federal Judiciary",
    "controversia prevista en la fracción xx del artículo 11 de la ley orgánica del poder judicial de la federación": "controversy under Art. 11, section XX, Organic Law of the Federal Judiciary",
}

CATEGORICAL = {
    "epoca": EPOCA_EN,
    "instancia": INSTANCIA_EN,
    "organo_juris": ORGANO_JURIS_EN,
    "tipo_tesis": TIPO_TESIS_EN,
    "materia": MATERIA_EN,
    "tipo_asunto": TIPO_ASUNTO_EN,
}


def _norm(s: str) -> str:
    return (
        re.sub(r"\s+", " ", s).strip(" +").lower()
    )  # "+amparo en revisión" is a data typo


def _map_value(v, mapping: dict, missing: set):
    """Translate one cell. Handles lists (materia) and keeps unknown values as they are."""
    if isinstance(v, (list, tuple)):
        return [_map_value(x, mapping, missing) for x in v]
    if not isinstance(v, str):
        return v
    lookup = {_norm(k): val for k, val in mapping.items()}
    out = lookup.get(_norm(v))
    if out is None:
        missing.add(v)
        return v
    return out


def translate_categoricals(df: pd.DataFrame) -> pd.DataFrame:
    for col, mapping in CATEGORICAL.items():
        if col not in df:
            continue
        missing: set = set()
        df[col] = df[col].map(lambda v: _map_value(v, mapping, missing))
        if missing:
            print(
                f"[{col}] {len(missing)} value(s) not in the dictionary, left in Spanish: "
                f"{sorted(missing)[:10]}"
            )
    return df


# ---------------------------------------------------------------------------------------------
# 2. Free text: cached machine translation
# ---------------------------------------------------------------------------------------------
class TranslationCache:
    """{spanish: english} dict persisted as JSON, one file per backend."""

    def __init__(self, backend: str):
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        self.path = CACHE_DIR / f"cache_{backend}.json"
        self.data: dict[str, str] = (
            json.loads(self.path.read_text(encoding="utf-8"))
            if self.path.exists()
            else {}
        )

    def save(self):
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(
            json.dumps(self.data, ensure_ascii=False, indent=0), encoding="utf-8"
        )
        tmp.replace(self.path)  # atomic: a crash mid-write never corrupts the cache


def _chunks(text: str, max_chars: int) -> list[str]:
    """Split long text on sentence boundaries so each piece fits the backend's limit."""
    if len(text) <= max_chars:
        return [text]
    parts, cur = [], ""
    for sent in re.split(r"(?<=[.;:])\s+", text):
        while len(sent) > max_chars:  # a single giant "sentence": hard cut
            parts.append(sent[:max_chars])
            sent = sent[max_chars:]
        if len(cur) + len(sent) + 1 > max_chars:
            parts.append(cur)
            cur = sent
        else:
            cur = f"{cur} {sent}".strip()
    if cur:
        parts.append(cur)
    return parts


def _google_translator(max_retries: int = 4, pause: float = 0.3):
    from deep_translator import GoogleTranslator

    gt = GoogleTranslator(source="es", target="en")

    def translate(texts: list[str]) -> list[str]:
        out = []
        for t in texts:
            pieces = []
            for piece in _chunks(t, 4500):  # Google's hard limit is 5000 chars
                for attempt in range(max_retries):
                    try:
                        pieces.append(gt.translate(piece) or "")
                        break
                    except Exception as e:  # rate limit / network: back off and retry
                        if attempt == max_retries - 1:
                            raise
                        wait = 2**attempt * 5
                        print(
                            f"  google error ({e.__class__.__name__}), retrying in {wait}s"
                        )
                        time.sleep(wait)
                time.sleep(pause)
            out.append(" ".join(pieces))
        return out

    return translate, 25  # save the cache every 25 strings


def _opus_translator(batch_size: int = 16):
    from transformers import pipeline

    pipe = pipeline("translation", model="Helsinki-NLP/opus-mt-es-en")

    def translate(texts: list[str]) -> list[str]:
        out = []
        for t in texts:
            pieces = _chunks(t, 1500)  # ~512-token model limit
            res = pipe(pieces, batch_size=batch_size, truncation=True)
            out.append(" ".join(r["translation_text"] for r in res))
        return out

    return translate, 50


BACKENDS = {"google": _google_translator, "opus": _opus_translator}


def translate_texts(texts, backend: str = "google") -> dict[str, str]:
    """Translate every unique non-empty string in `texts`. Returns {spanish: english}."""
    cache = TranslationCache(backend)
    todo = sorted(
        {t for t in texts if isinstance(t, str) and t.strip()} - cache.data.keys()
    )
    print(f"[{backend}] {len(cache.data)} cached, {len(todo)} to translate")
    if todo:
        translate, save_every = BACKENDS[backend]()
        try:
            for i in range(0, len(todo), save_every):
                batch = todo[i : i + save_every]
                cache.data.update(zip(batch, translate(batch)))
                cache.save()
                print(f"  {min(i + save_every, len(todo))}/{len(todo)}")
        finally:
            cache.save()  # keep everything finished so far, even on Ctrl-C or a ban
    return cache.data


# ---------------------------------------------------------------------------------------------
# 3. Put it together
# ---------------------------------------------------------------------------------------------
def translate_cluster_df(
    df: pd.DataFrame,
    text_cols: tuple[str, ...] = ("rubro", "label"),
    backend: str = "google",
) -> pd.DataFrame:
    """Return an English copy of `df`. The original is not modified.

    `text_cols` are machine-translated. Add "texto" only if you really need it: it is ~300M
    characters for the full corpus, which takes a very long time locally and is far beyond any
    free API quota.
    """
    out = translate_categoricals(df.copy())
    cols = [c for c in text_cols if c in out]
    if cols:
        lookup = translate_texts(pd.concat([out[c] for c in cols]), backend=backend)
        for c in cols:
            out[c] = out[c].map(lambda v: lookup.get(v, v) if isinstance(v, str) else v)
    return out


def main():
    p = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    p.add_argument("--input", type=Path, default=ROOT / "data/json_input/tesis.json")
    p.add_argument(
        "--output", type=Path, default=ROOT / "data/json_input/tesis_en.json"
    )
    p.add_argument("--backend", choices=BACKENDS, default="google")
    p.add_argument("--text-cols", nargs="*", default=["rubro", "label"])
    args = p.parse_args()

    df = pd.read_json(args.input)
    en = translate_cluster_df(df, tuple(args.text_cols), backend=args.backend)
    en.to_json(args.output, orient="records", force_ascii=False)
    print(f"wrote {len(en)} rows -> {args.output}")


if __name__ == "__main__":
    main()
