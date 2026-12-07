from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from content.importer import read_csv_dir, read_xlsx, run_import


class Command(BaseCommand):
    help = "Import the word bank from the Excel template (.xlsx) or a folder of CSVs (Words.csv, Examples.csv…)."

    def add_arguments(self, parser):
        parser.add_argument("path", help="An .xlsx file, or a folder containing the CSV files.")
        parser.add_argument("--dry-run", action="store_true", help="Check the file and report, write nothing.")
        parser.add_argument("--publish", action="store_true", help="Publish new words immediately instead of draft.")

    def handle(self, path, dry_run, publish, **opts):
        p = Path(path)
        if p.is_dir():
            sheets = read_csv_dir(p)
        elif p.suffix.lower() == ".xlsx" and p.exists():
            with p.open("rb") as fh:
                sheets = read_xlsx(fh)
        else:
            raise CommandError(f"{path} is not an .xlsx file or a folder of CSVs.")

        report = run_import(sheets, dry_run=dry_run, publish=publish)
        if not report.ok:
            raise CommandError(report.as_text())
        self.stdout.write(self.style.SUCCESS(report.as_text()))
