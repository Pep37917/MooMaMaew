from django.db import migrations

# The tags used in the frontend prototype (src/data/words.js) and listed on the
# template's Lists sheet. The importer rejects any tag not in this table.
TAGS = ["Noun", "Verb", "Adjective", "Adverb", "Common Use", "Slang"]


def seed(apps, schema_editor):
    TypeTag = apps.get_model("content", "TypeTag")
    for name in TAGS:
        TypeTag.objects.get_or_create(name=name)


def unseed(apps, schema_editor):
    apps.get_model("content", "TypeTag").objects.filter(name__in=TAGS, words__isnull=True).delete()


class Migration(migrations.Migration):
    dependencies = [("content", "0001_initial")]
    operations = [migrations.RunPython(seed, unseed)]
