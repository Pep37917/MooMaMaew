"""
DEV ONLY. Loads the frontend prototype's hand-written data (src/data/words.js,
src/data/clusters.js, plus the turtle prompt, dictionaries and notices that were
hard-coded in components) so a local database shows what the screens showed
before the API existed. Re-runnable. Never run against production: the real
word bank comes from the content team's Excel import.

    node backend/scripts/export_prototype.mjs > backend/content/fixtures/prototype.json
    python manage.py seed_prototype
"""
import json
from datetime import date
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from content.models import (
    AltPrompt, AltPromptGroup, AltPromptSolution, Cluster, Dictionary, Example, Notice, ThaiAlternative,
    TypeTag, Word, WordComponent,
)

FIXTURE = Path(__file__).resolve().parents[2] / "fixtures" / "prototype.json"
PUBLISHED = Word.Status.PUBLISHED


class Command(BaseCommand):
    help = "DEV ONLY: seed the database with the frontend prototype's sample data."

    def handle(self, **opts):
        if not settings.DEBUG:
            raise CommandError("Refusing to seed demo data with DEBUG off.")
        data = json.loads(FIXTURE.read_text(encoding="utf-8"))
        with transaction.atomic():
            self._seed(data)
        self.stdout.write(self.style.SUCCESS(
            f"Seeded {Word.objects.count()} words, {Cluster.objects.count()} clusters, "
            f"{AltPrompt.objects.count()} prompt(s), {Dictionary.objects.count()} dictionaries."))

    def _seed(self, data):
        clusters = {}
        for n, c in enumerate(data["clusters"]):
            clusters[c["id"]], _ = Cluster.objects.update_or_create(slug=c["id"], defaults={
                "name": c["name"], "icon": c["icon"], "sort_order": n,
                "accent_from": c["accent"]["from"], "accent_to": c["accent"]["to"], "accent_shadow": c["accent"]["shadow"],
            })
        tags = {t.name: t for t in TypeTag.objects.all()}

        words = {}
        for w in data["words"]:
            obj, _ = Word.objects.update_or_create(slug=w["id"], defaults={
                "thai": w["thai"], "roman": w["roman"], "tone": w["tone"], "definition": w["definition"],
                "gloss": w["en"], "accepted": w["accepted"], "eng_alt": w["engAlt"],
                "explanation": w["explanation"], "final_consonant": w["finalConsonant"] or "", "status": PUBLISHED,
            })
            obj.clusters.set([clusters[t["cluster"]] for t in w["clusterTags"] if t["cluster"] in clusters])
            obj.type_tags.set([tags[t] for t in w["typeTags"] if t in tags])
            obj.examples.all().delete()
            Example.objects.bulk_create([Example(word=obj, thai=e["thai"], en=e["en"], position=i)
                                         for i, e in enumerate(w["examples"], 1)])
            obj.thai_alternatives.all().delete()
            ThaiAlternative.objects.bulk_create([ThaiAlternative(word=obj, thai=a["thai"], en=a.get("en", ""), position=i)
                                                 for i, a in enumerate(w["thaiAlt"], 1)])
            words[obj.slug] = obj

        # Cluster word gardens: words that only exist as cluster tiles (no roman/tone
        # in the prototype). Their roman is left blank and tone defaulted to mid.
        for c in data["clusters"]:
            for cw in c["words"]:
                obj, created = Word.objects.get_or_create(slug=f"{c['id']}-{cw['id']}", defaults={
                    "thai": cw["thai"], "roman": "", "tone": "mid", "definition": cw["en"], "status": PUBLISHED,
                })
                obj.clusters.add(clusters[c["id"]])

        # Prototype `compositions` mixed two directions. A composition whose Thai is
        # part of this word's Thai is a component; otherwise this word is its component.
        WordComponent.objects.all().delete()
        for w in data["words"]:
            for pos, comp in enumerate(w.get("compositions", []), 1):
                other = words.get(comp["id"])
                if not other:
                    continue
                if comp["thai"] in w["thai"] and comp["thai"] != w["thai"]:
                    WordComponent.objects.get_or_create(compound=words[w["id"]], component=other, defaults={"position": pos})
                elif w["thai"] in comp["thai"]:
                    n = WordComponent.objects.filter(compound=other).count() + 1
                    WordComponent.objects.get_or_create(compound=other, component=words[w["id"]], defaults={"position": n})

        # Alternative review prompt (was PROMPTS in AlternativeReviewSession.jsx).
        prompt, _ = AltPrompt.objects.update_or_create(slug="turtle", defaults={
            "art": "turtle", "required": 3, "status": PUBLISHED,
            "tip": "“โคตร” is casual slang — perfect with friends, but swap it for “มาก” in polite or formal settings.",
        })
        prompt.groups.all().delete()
        for pos, (key, category, color, ids) in enumerate([
            ("noun", "Noun", "#B678E0", ["tao"]),
            ("adjective", "Adjective", "#4FB06A", ["khiao", "yai"]),
            ("slang", "Slang", "#F0865E", ["kord", "maak"]),
        ], 1):
            g = AltPromptGroup.objects.create(prompt=prompt, key=key, category=category, color=color, position=pos)
            g.words.set([words[i] for i in ids if i in words])
        prompt.solutions.all().delete()
        AltPromptSolution.objects.bulk_create([
            AltPromptSolution(prompt=prompt, thai=t, en=e, position=i) for i, (t, e) in enumerate([
                ("เต่าสีเขียวตัวใหญ่มาก", "A very big green turtle"),
                ("เต่าตัวนี้ทั้งเขียวทั้งใหญ่", "This turtle is both green and big"),
                ("เต่าเขียวตัวนี้โคตรใหญ่", "This green turtle is crazy big (slang)"),
            ], 1)
        ])

        for slug, name, kind, url in [
            ("google-translate", "Google Translate", "google", "https://translate.google.com/?sl=th&tl=en&text={thai}"),
            ("longdo", "Longdo", "generic", "https://dict.longdo.com/search/{thai}"),
        ]:
            Dictionary.objects.update_or_create(slug=slug, defaults={"name": name, "kind": kind, "url_template": url})

        for version, day, items in [
            ("6.9", date(2026, 1, 1), ["New lesson pipeline", "Improved audio playback"]),
            ("6.7", date(2025, 12, 20), ["Dark mode polish", "Various bug fixes"]),
            ("6.5", date(2025, 12, 5), ["Festival mode added", "New lotus streak animation"]),
        ]:
            Notice.objects.update_or_create(version=version, defaults={"published_on": day, "items": items})
