from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.test import TestCase

from .models import Dictionary, Word, WordComponent


def make_word(slug, thai, **kw):
    defaults = {"definition": slug}
    defaults.update(kw)
    return Word.objects.create(slug=slug, thai=thai, **defaults)


class WordTests(TestCase):
    def test_accepted_meanings_matches_frontend(self):
        w = make_word("tuyen", "ตู้เย็น", definition="Fridge ", accepted=["refrigerator", " The Fridge", ""])
        self.assertEqual(w.accepted_meanings(), ["fridge", "refrigerator", "the fridge"])

    def test_display_gloss_falls_back_to_definition(self):
        self.assertEqual(make_word("maa", "หมา", definition="dog").display_gloss, "dog")

    def test_slug_format_is_validated(self):
        w = Word(slug="Bad Slug", thai="x", definition="x")
        with self.assertRaises(ValidationError):
            w.full_clean()

    def test_components_and_compounds_are_one_relation(self):
        tu, yen = make_word("tu", "ตู้"), make_word("yen", "เย็น")
        tuyen = make_word("tuyen", "ตู้เย็น")
        WordComponent.objects.create(compound=tuyen, component=tu, position=1)
        WordComponent.objects.create(compound=tuyen, component=yen, position=2)
        self.assertEqual([c.slug for c in tuyen.components.order_by("compound_links__position")], ["tu", "yen"])
        self.assertEqual([c.slug for c in yen.compounds.all()], ["tuyen"])

    def test_word_cannot_be_its_own_component(self):
        w = make_word("tu", "ตู้")
        with self.assertRaises(IntegrityError):
            WordComponent.objects.create(compound=w, component=w)


    def test_numeric_ids_are_valid(self):
        Word(slug="101", thai="ไม่", definition="no").full_clean()

    def test_words_keep_import_order(self):
        for slug in ("2", "10", "1"):
            make_word(slug, slug)
        self.assertEqual(list(Word.objects.values_list("slug", flat=True)), ["2", "10", "1"])


class DictionaryTests(TestCase):
    def test_url_for_encodes_thai(self):
        d = Dictionary.objects.create(slug="longdo", name="Longdo", url_template="https://dict.longdo.com/search/{thai}")
        url = d.url_for(make_word("nam", "น้ำ"))
        self.assertTrue(url.startswith("https://dict.longdo.com/search/%E0%B8"))
