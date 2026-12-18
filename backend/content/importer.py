"""
Word-bank importer for the Excel template in docs/import-template/.

    sheets = read_xlsx(file)            # or read_csv_dir(path)
    report = run_import(sheets, dry_run=True)

Rules
- All or nothing: if any row has an error, nothing is written.
- Words and clusters are matched by id (slug): new ones are created, existing
  ones updated. Words absent from the file are left untouched (never deleted).
- For each word in the file, its examples, Thai alternatives and components
  are REPLACED by what the file lists for it.
- Meanings come in three columns (meaning_1 required, 2 and 3 optional) instead
  of a "|" list; meaning_1 is the one shown, all three are accepted answers.
- New words are created as draft unless publish=True; existing words keep
  their status.
"""
import csv
import re
from dataclasses import dataclass, field
from pathlib import Path

from django.db import transaction

from .models import Cluster, Example, ThaiAlternative, TypeTag, Word, WordComponent

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MEANINGS = ("meaning_1", "meaning_2", "meaning_3")
CHILD_SHEETS = ("Examples", "ThaiAlternatives")
# Columns only the first template had; seeing one means the file is outdated.
OLD_TEMPLATE_COLUMNS = {"roman", "tone", "definition", "accepted", "en"}

# sheet -> (required columns, optional columns). Must match the template.
SCHEMA = {
    "Clusters": (["id", "name"], ["icon"]),
    "Words": (
        ["id", "thai", "meaning_1", "clusters"],
        ["meaning_2", "meaning_3", "eng_alt", "explanation", "type_tags", "final_consonant", "components"],
    ),
    # word_thai is a reading aid only (word ids are numbers): checked, never stored.
    "Examples": (["word_id", "thai", "en"], ["word_thai"]),
    "ThaiAlternatives": (["word_id", "thai"], ["en", "word_thai"]),
}
REQUIRED_SHEETS = ("Words",)


# ── reading ──────────────────────────────────────────────────────────────────

def _cell_text(value):
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return str(value).strip()


def _header(cells):
    """Column names up to the first blank header cell; anything after a gap (notes) is ignored."""
    names = []
    for c in cells:
        text = _cell_text(c)
        if not text:
            break
        names.append(text)
    return names


def _rows(names, body_rows):
    """Yield (excel_row_number, {column: text}) skipping fully blank rows."""
    for offset, values in enumerate(body_rows, start=2):
        row = {name: _cell_text(v) for name, v in zip(names, values) if name}
        if any(row.values()):
            yield offset, row


def read_xlsx(fileobj):
    """Return {sheet_name: (header, [(row_number, row_dict), ...])} for known sheets."""
    from openpyxl import load_workbook

    wb = load_workbook(fileobj, read_only=True, data_only=True)
    sheets = {}
    for name in SCHEMA:
        if name not in wb.sheetnames:
            continue
        it = wb[name].iter_rows(values_only=True)
        header = _header(next(it, ()))
        sheets[name] = (header, list(_rows(header, it)))
    wb.close()
    return sheets


def read_csv_dir(path):
    """Same as read_xlsx, from a folder of UTF-8 CSV files named after the sheets (Words.csv…)."""
    sheets = {}
    for name in SCHEMA:
        f = Path(path) / f"{name}.csv"
        if not f.exists():
            continue
        with f.open(encoding="utf-8-sig", newline="") as fh:
            reader = csv.reader(fh)
            header = _header(next(reader, []))
            sheets[name] = (header, list(_rows(header, reader)))
    return sheets


def split_list(text):
    """'a | b|  | a' -> ['a', 'b'] (trimmed, blanks dropped, de-duplicated, order kept)."""
    out = []
    for part in text.split("|"):
        part = part.strip()
        if part and part not in out:
            out.append(part)
    return out


# ── report ───────────────────────────────────────────────────────────────────

@dataclass
class ImportReport:
    dry_run: bool
    errors: list = field(default_factory=list)      # (sheet, row, column, message)
    created: dict = field(default_factory=dict)     # sheet -> count
    updated: dict = field(default_factory=dict)
    applied: bool = False

    @property
    def ok(self):
        return not self.errors

    def error(self, sheet, row, column, message):
        self.errors.append((sheet, row, column, message))

    def as_text(self):
        lines = []
        if self.errors:
            lines.append(f"{len(self.errors)} problem(s) found. Nothing was imported.")
            for sheet, row, col, msg in self.errors:
                where = f"{sheet} row {row}" if row else sheet
                lines.append(f"  {where}{f' [{col}]' if col else ''}: {msg}")
            return "\n".join(lines)
        verb = "Would import" if self.dry_run else "Imported"
        for sheet in SCHEMA:
            c, u = self.created.get(sheet, 0), self.updated.get(sheet, 0)
            if c or u:
                lines.append(f"{verb} {sheet}: {c} new, {u} updated/replaced")
        return "\n".join(lines) or "Nothing to import."


# ── validation ───────────────────────────────────────────────────────────────

def _validate(sheets, report):
    for name in REQUIRED_SHEETS:
        if name not in sheets:
            report.error(name, None, None, "Sheet is missing.")
    if OLD_TEMPLATE_COLUMNS & set(sheets.get("Words", ((), []))[0]):
        report.error("Words", 1, None, "This file uses the old template (with roman/tone/definition columns). "
                                       "Download the new template and copy the words into it.")
        return
    for name, (header, _) in sheets.items():
        required, optional = SCHEMA[name]
        for col in required:
            if col not in header:
                report.error(name, 1, col, "Required column is missing.")
        for col in header:
            if col not in required and col not in optional:
                report.error(name, 1, col, "Unknown column. Do not rename or add columns.")
    if not report.ok:
        return

    def require(sheet, rownum, row, cols):
        for col in cols:
            if not row.get(col):
                report.error(sheet, rownum, col, "Required value is empty.")

    # Clusters
    file_clusters = {}
    for rownum, row in sheets.get("Clusters", ((), []))[1]:
        require("Clusters", rownum, row, SCHEMA["Clusters"][0])
        slug = row.get("id", "")
        if slug and not SLUG_RE.match(slug):
            report.error("Clusters", rownum, "id", f"'{slug}' is not a valid id (lowercase a-z, 0-9, hyphens).")
        elif slug in file_clusters:
            report.error("Clusters", rownum, "id", f"Duplicate id '{slug}' (also on row {file_clusters[slug]}).")
        elif slug:
            file_clusters[slug] = rownum
    known_clusters = set(file_clusters) | set(Cluster.objects.values_list("slug", flat=True))
    known_tags = set(TypeTag.objects.values_list("name", flat=True))

    # Words
    file_words = {}
    for rownum, row in sheets["Words"][1]:
        require("Words", rownum, row, SCHEMA["Words"][0])
        slug = row.get("id", "")
        if slug and not SLUG_RE.match(slug):
            report.error("Words", rownum, "id", f"'{slug}' is not a valid id (lowercase a-z, 0-9, hyphens).")
        elif slug in file_words:
            report.error("Words", rownum, "id", f"Duplicate id '{slug}' (also on row {file_words[slug]}).")
        elif slug:
            file_words[slug] = rownum
        for col in MEANINGS:
            if "|" in row.get(col, ""):
                report.error("Words", rownum, col, "One meaning per column; put the next one in the next meaning column.")
        for c in split_list(row.get("clusters", "")):
            if c not in known_clusters:
                report.error("Words", rownum, "clusters", f"Unknown cluster '{c}'. Add it to the Clusters sheet.")
        for t in split_list(row.get("type_tags", "")):
            if t not in known_tags:
                report.error("Words", rownum, "type_tags", f"Unknown type tag '{t}'. Allowed: {', '.join(sorted(known_tags))}.")
        if len(row.get("final_consonant", "")) > 2:
            report.error("Words", rownum, "final_consonant", "Must be a single Thai consonant.")
        for field_name, limit in (("thai", 100), *((m, 120) for m in MEANINGS)):
            if len(row.get(field_name, "")) > limit:
                report.error("Words", rownum, field_name, f"Longer than {limit} characters.")

    known_words = set(file_words) | set(Word.objects.values_list("slug", flat=True))
    for rownum, row in sheets["Words"][1]:
        for c in split_list(row.get("components", "")):
            if c == row.get("id"):
                report.error("Words", rownum, "components", "A word cannot be its own component.")
            elif c not in known_words:
                report.error("Words", rownum, "components", f"Unknown word id '{c}'. Add that word too.")

    # Child sheets: word_id must be a word in this file (that's what gets replaced).
    # word_thai, when filled in, must be that word — catches a mistyped number.
    thai_by_id = {row.get("id"): row.get("thai", "") for _, row in sheets["Words"][1]}
    for sheet in CHILD_SHEETS:
        for rownum, row in sheets.get(sheet, ((), []))[1]:
            require(sheet, rownum, row, SCHEMA[sheet][0])
            wid = row.get("word_id", "")
            if wid and wid not in file_words:
                report.error(sheet, rownum, "word_id", f"'{wid}' is not an id in the Words sheet of this file.")
            elif wid and row.get("word_thai") and row["word_thai"] != thai_by_id[wid]:
                report.error(sheet, rownum, "word_thai",
                             f"Word {wid} is '{thai_by_id[wid]}', not '{row['word_thai']}'. Check the word_id.")


# ── apply ────────────────────────────────────────────────────────────────────

def _count(report, sheet, created):
    bucket = report.created if created else report.updated
    bucket[sheet] = bucket.get(sheet, 0) + 1


def _apply(sheets, report, publish):
    for _, row in sheets.get("Clusters", ((), []))[1]:
        _, created = Cluster.objects.update_or_create(
            slug=row["id"], defaults={"name": row["name"], "icon": row.get("icon", "")},
        )
        _count(report, "Clusters", created)

    clusters = {c.slug: c for c in Cluster.objects.all()}
    tags = {t.name: t for t in TypeTag.objects.all()}
    words = {}
    for _, row in sheets["Words"][1]:
        meanings = []
        for col in MEANINGS:
            m = row.get(col, "")
            if m and m.lower() not in (x.lower() for x in meanings):
                meanings.append(m)
        defaults = {
            "thai": row["thai"], "definition": meanings[0], "gloss": "", "accepted": meanings[1:],
            "eng_alt": split_list(row.get("eng_alt", "")),
            "explanation": row.get("explanation", ""), "final_consonant": row.get("final_consonant", ""),
        }
        word, created = Word.objects.get_or_create(slug=row["id"], defaults=defaults)
        if created:
            if publish:
                word.status = Word.Status.PUBLISHED
                word.save(update_fields=["status"])
        else:
            for k, v in defaults.items():
                setattr(word, k, v)
            word.save()
        word.clusters.set([clusters[c] for c in split_list(row["clusters"])])
        word.type_tags.set([tags[t] for t in split_list(row.get("type_tags", ""))])
        words[word.slug] = word
        _count(report, "Words", created)

    # Components (after every word in the file exists).
    WordComponent.objects.filter(compound__in=words.values()).delete()
    lookup = {w.slug: w for w in Word.objects.filter(slug__in={
        c for _, row in sheets["Words"][1] for c in split_list(row.get("components", ""))
    })}
    for _, row in sheets["Words"][1]:
        for pos, c in enumerate(split_list(row.get("components", "")), start=1):
            WordComponent.objects.create(compound=words[row["id"]], component=lookup[c], position=pos)

    # Child rows: replace per word, in file order.
    builders = {
        "Examples": (Example, lambda w, r: Example(word=w, thai=r["thai"], en=r["en"])),
        "ThaiAlternatives": (ThaiAlternative, lambda w, r: ThaiAlternative(word=w, thai=r["thai"], en=r.get("en", ""))),
    }
    for sheet, (model, build) in builders.items():
        if sheet not in sheets:
            continue
        model.objects.filter(word__in=words.values()).delete()
        counters = {}
        objs = []
        for _, row in sheets[sheet][1]:
            obj = build(words[row["word_id"]], row)
            counters[row["word_id"]] = counters.get(row["word_id"], 0) + 1
            obj.position = counters[row["word_id"]]
            objs.append(obj)
        model.objects.bulk_create(objs)
        report.created[sheet] = len(objs)


def _preview_counts(sheets, report):
    existing_clusters = set(Cluster.objects.values_list("slug", flat=True))
    existing_words = set(Word.objects.values_list("slug", flat=True))
    for _, row in sheets.get("Clusters", ((), []))[1]:
        _count(report, "Clusters", row["id"] not in existing_clusters)
    for _, row in sheets["Words"][1]:
        _count(report, "Words", row["id"] not in existing_words)
    for sheet in CHILD_SHEETS:
        if sheet in sheets:
            report.created[sheet] = len(sheets[sheet][1])


def run_import(sheets, *, dry_run=False, publish=False):
    report = ImportReport(dry_run=dry_run)
    _validate(sheets, report)
    if not report.ok:
        return report
    if dry_run:
        _preview_counts(sheets, report)
        return report
    with transaction.atomic():
        _apply(sheets, report, publish)
    report.applied = True
    return report
