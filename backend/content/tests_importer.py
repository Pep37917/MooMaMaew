import io
from pathlib import Path

from django.core.management import CommandError, call_command
from django.test import TestCase
from django.urls import reverse
from openpyxl import Workbook

from accounts.models import User

from .importer import SCHEMA, read_xlsx, run_import, split_list
from .models import Cluster, Example, ThaiAlternative, Word

TEMPLATE = Path(__file__).resolve().parents[2] / "docs" / "import-template" / "MooMaMaew-word-import-template.xlsx"

WORD_HEADER = SCHEMA["Words"][0] + SCHEMA["Words"][1]


def word_row(slug, thai, **kw):
    row = {"id": slug, "thai": thai, "meaning_1": slug, "clusters": "general"}
    row.update(kw)
    return [row.get(h, "") for h in WORD_HEADER]


def workbook(words=(), clusters=(("general", "General", "🧩"),), examples=(), alts=(),
             example_header=("word_id", "thai", "en")):
    wb = Workbook()
    wb.remove(wb.active)
    data = {
        "Clusters": (["id", "name", "icon"], clusters),
        "Words": (WORD_HEADER, words),
        "Examples": (list(example_header), examples),
        "ThaiAlternatives": (["word_id", "thai", "en"], alts),
    }
    for name, (header, rows) in data.items():
        ws = wb.create_sheet(name)
        ws.append(header)
        for r in rows:
            ws.append(list(r))
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf


def sheets_of(**kw):
    return read_xlsx(workbook(**kw))


class SplitListTests(TestCase):
    def test_split(self):
        self.assertEqual(split_list(" a | b|  | a "), ["a", "b"])
        self.assertEqual(split_list(""), [])


class ImportTests(TestCase):
    def test_creates_everything_as_draft(self):
        r = run_import(sheets_of(
            words=[word_row("tu", "ตู้"), word_row("yen", "เย็น"),
                   word_row("tuyen", "ตู้เย็น", meaning_1="fridge", meaning_2="refrigerator", meaning_3="the fridge",
                            type_tags="Noun | Common Use", components="tu | yen")],
            examples=[("tuyen", "ช่วยปิดตู้เย็นด้วย", "Please close the fridge"), ("tuyen", "ตู้เย็นเสีย", "Broken")],
            alts=[("tuyen", "ตู้แช่", "chiller")],
        ))
        self.assertTrue(r.ok, r.as_text())
        w = Word.objects.get(slug="tuyen")
        self.assertEqual(w.status, Word.Status.DRAFT)
        self.assertEqual(w.definition, "fridge")
        self.assertEqual(w.accepted, ["refrigerator", "the fridge"])
        self.assertEqual(w.accepted_meanings(), ["fridge", "refrigerator", "the fridge"])
        self.assertEqual(sorted(w.type_tags.values_list("name", flat=True)), ["Common Use", "Noun"])
        self.assertEqual([c.slug for c in w.components.order_by("compound_links__position")], ["tu", "yen"])
        self.assertEqual([e.position for e in w.examples.all()], [1, 2])
        self.assertEqual(w.thai_alternatives.get().en, "chiller")

    def test_numeric_ids_like_mai_and_mai(self):
        # ไม่ and ไม้ would both be "mai" as romanized ids; numbers keep them apart.
        r = run_import(sheets_of(words=[word_row(1, "ไม่", meaning_1="no"), word_row(2, "ไม้", meaning_1="wood")],
                                 examples=[(2, "โต๊ะไม้", "a wooden table")]))
        self.assertTrue(r.ok, r.as_text())
        self.assertEqual(Word.objects.get(slug="2").thai, "ไม้")
        self.assertEqual(Example.objects.get().word.slug, "2")

    def test_only_meaning_1_is_required_and_duplicates_collapse(self):
        r = run_import(sheets_of(words=[word_row("a", "ก", meaning_1="Chicken", meaning_2="", meaning_3="chicken")]))
        self.assertTrue(r.ok, r.as_text())
        self.assertEqual((Word.objects.get().definition, Word.objects.get().accepted), ("Chicken", []))

    def test_word_thai_catches_a_mistyped_number(self):
        header = ("word_id", "word_thai", "thai", "en")
        ok = run_import(sheets_of(words=[word_row(1, "ไม่"), word_row(2, "ไม้")], example_header=header,
                                  examples=[(2, "ไม้", "โต๊ะไม้", "a wooden table")]))
        self.assertTrue(ok.ok, ok.as_text())
        bad = run_import(sheets_of(words=[word_row(1, "ไม่"), word_row(2, "ไม้")], example_header=header,
                                   examples=[(1, "ไม้", "โต๊ะไม้", "a wooden table")]))
        self.assertIn("Word 1 is 'ไม่', not 'ไม้'", bad.as_text())

    def test_old_template_is_recognised(self):
        wb = Workbook()
        ws = wb.active
        ws.title = "Words"
        ws.append(["id", "thai", "roman", "tone", "definition", "clusters"])
        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        self.assertIn("old template", run_import(read_xlsx(buf)).as_text())

    def test_reimport_updates_and_replaces_children(self):
        run_import(sheets_of(words=[word_row("nam", "น้ำ", meaning_1="water")],
                             examples=[("nam", "a", "A"), ("nam", "b", "B")]))
        Word.objects.filter(slug="nam").update(status=Word.Status.PUBLISHED)
        r = run_import(sheets_of(words=[word_row("nam", "น้ำ", meaning_1="h2o")], examples=[("nam", "c", "C")]))
        self.assertTrue(r.ok, r.as_text())
        w = Word.objects.get(slug="nam")
        self.assertEqual(w.definition, "h2o")
        self.assertEqual(w.status, Word.Status.PUBLISHED)  # status kept on update
        self.assertEqual(list(w.examples.values_list("thai", flat=True)), ["c"])
        self.assertEqual(r.updated["Words"], 1)

    def test_words_not_in_file_are_untouched(self):
        run_import(sheets_of(words=[word_row("a", "ก"), word_row("b", "ข")], examples=[("a", "x", "X")]))
        run_import(sheets_of(words=[word_row("b", "ข")]))
        self.assertEqual(Word.objects.count(), 2)
        self.assertEqual(Example.objects.filter(word__slug="a").count(), 1)

    def test_publish_flag(self):
        run_import(sheets_of(words=[word_row("a", "ก")]), publish=True)
        self.assertEqual(Word.objects.get().status, Word.Status.PUBLISHED)

    def test_dry_run_writes_nothing(self):
        r = run_import(sheets_of(words=[word_row("a", "ก")]), dry_run=True)
        self.assertTrue(r.ok)
        self.assertEqual(r.created["Words"], 1)
        self.assertFalse(Word.objects.exists())
        self.assertFalse(Cluster.objects.exists())

    def test_any_error_means_nothing_written(self):
        r = run_import(sheets_of(words=[word_row("good", "ก"), word_row("Bad Id", "ข")]))
        self.assertFalse(r.ok)
        self.assertFalse(Word.objects.exists())

    def test_validation_messages(self):
        r = run_import(sheets_of(
            words=[
                word_row("dup", "ก"), word_row("dup", "ข"),
                word_row("t", "ค", meaning_2="water | h2o"),
                word_row("c", "ง", clusters="nope"),
                word_row("g", "จ", type_tags="Pronoun"),
                word_row("s", "ฉ", components="s"),
                word_row("m", "ช", components="missing"),
                word_row("e", "", meaning_1=""),
            ],
            examples=[("ghost", "x", "X")],
        ))
        text = r.as_text()
        for expected in ["Duplicate id 'dup'", "[meaning_2]: One meaning per column", "Unknown cluster 'nope'",
                         "Unknown type tag 'Pronoun'", "cannot be its own component", "Unknown word id 'missing'",
                         "[thai]: Required value is empty", "[meaning_1]: Required value is empty",
                         "'ghost' is not an id"]:
            self.assertIn(expected, text)

    def test_missing_and_unknown_columns(self):
        wb = Workbook()
        ws = wb.active
        ws.title = "Words"
        ws.append(["id", "thai", "colour"])
        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        text = run_import(read_xlsx(buf)).as_text()
        self.assertIn("[meaning_1]: Required column is missing", text)
        self.assertIn("[colour]: Unknown column", text)

    def test_shipped_template_imports_cleanly(self):
        with TEMPLATE.open("rb") as fh:
            r = run_import(read_xlsx(fh))
        self.assertTrue(r.ok, r.as_text())
        self.assertEqual(Word.objects.count(), 6)
        self.assertEqual(Cluster.objects.count(), 6)
        self.assertEqual(ThaiAlternative.objects.count(), 3)


class CommandTests(TestCase):
    def test_command_imports_template(self):
        out = io.StringIO()
        call_command("import_words", str(TEMPLATE), "--dry-run", stdout=out)
        self.assertIn("Would import Words: 6 new", out.getvalue())
        self.assertFalse(Word.objects.exists())

    def test_command_fails_on_errors(self):
        path = Path(self.id().replace(".", "_") + ".xlsx")
        try:
            path.write_bytes(workbook(words=[word_row("Bad Id", "ก")]).getvalue())
            with self.assertRaises(CommandError):
                call_command("import_words", str(path), stdout=io.StringIO())
        finally:
            path.unlink(missing_ok=True)


class AdminImportTests(TestCase):
    def setUp(self):
        self.url = reverse("admin:content_word_import")

    def login(self, role):
        user = User.objects.create_user(f"{role}@example.com", "pw-123456!", role=role)
        self.client.force_login(user)

    def test_editor_can_check_then_import(self):
        self.login(User.Role.EDITOR)
        f = workbook(words=[word_row("nam", "น้ำ")])
        f.name = "words.xlsx"
        resp = self.client.post(self.url, {"file": f})
        self.assertContains(resp, "Check passed")
        self.assertFalse(Word.objects.exists())
        token = resp.context["token"]
        resp = self.client.post(self.url, {"token": token, "publish": "on"})
        self.assertRedirects(resp, reverse("admin:content_word_changelist"))
        self.assertEqual(Word.objects.get().status, Word.Status.PUBLISHED)

    def test_errors_are_listed(self):
        self.login(User.Role.EDITOR)
        f = workbook(words=[word_row("Bad Id", "ก")])
        f.name = "words.xlsx"
        resp = self.client.post(self.url, {"file": f})
        self.assertContains(resp, "nothing was imported")
        self.assertContains(resp, "is not a valid id")

    def test_bad_token_is_rejected(self):
        self.login(User.Role.EDITOR)
        resp = self.client.post(self.url, {"token": "../../etc/passwd"})
        self.assertRedirects(resp, self.url)

    def test_learner_cannot_open_import(self):
        self.login(User.Role.LEARNER)
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, 302)  # sent to admin login
