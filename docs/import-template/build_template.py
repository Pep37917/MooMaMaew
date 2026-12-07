"""Build the MooMaMaew word-bank import template (.xlsx)."""
import sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.comments import Comment

OUT = sys.argv[1]
FONT = "Arial"
MAX_ROW = 5000  # validation / formatting range per sheet

REQ_FILL = PatternFill("solid", fgColor="2E7D32")   # required header: dark green
OPT_FILL = PatternFill("solid", fgColor="90A4AE")   # optional header: grey-blue
INPUT_FILL = PatternFill("solid", fgColor="FFF9C4")  # cells to fill in: pale yellow
DUP_FILL = PatternFill("solid", fgColor="FFCDD2")   # problem highlight: pale red
EX_FONT = Font(name=FONT, color="757575", italic=True)
BODY = Font(name=FONT)
HEAD = Font(name=FONT, bold=True, color="FFFFFF")
thin = Side(style="thin", color="CFD8DC")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)

TONES = ["mid", "low", "falling", "high", "rising"]
TYPE_TAGS = ["Noun", "Verb", "Adjective", "Adverb", "Common Use", "Slang"]
CLUSTERS = [
    ("work", "Work", "💼"), ("school", "School", "🎒"), ("general", "General", "🧩"),
    ("food", "Food", "🍜"), ("travel", "Travel", "✈️"), ("family", "Family", "👨‍👩‍👧"),
]

wb = Workbook()


def build_sheet(ws, cols, examples):
    """cols: list of (header, required, width, note). Writes header, examples, styling."""
    for c, (name, req, width, note) in enumerate(cols, start=1):
        cell = ws.cell(row=1, column=c, value=name)
        cell.font = HEAD
        cell.fill = REQ_FILL if req else OPT_FILL
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = BORDER
        cell.comment = Comment(("REQUIRED. " if req else "Optional. ") + note, "MooMaMaew")
        ws.column_dimensions[cell.column_letter].width = width
    for r, row in enumerate(examples, start=2):
        for c, val in enumerate(row, start=1):
            cell = ws.cell(row=r, column=c, value=val)
            cell.font = EX_FONT
            cell.border = BORDER
            cell.alignment = Alignment(vertical="top", wrap_text=True)
    # Pale-yellow input area below the examples, plain font for real data.
    for r in range(len(examples) + 2, len(examples) + 52):
        for c in range(1, len(cols) + 1):
            cell = ws.cell(row=r, column=c)
            cell.fill = INPUT_FILL
            cell.font = BODY
            cell.border = BORDER
    ws.freeze_panes = "B2"
    ws.row_dimensions[1].height = 22


def add_list_validation(ws, col_letter, formula, prompt):
    dv = DataValidation(type="list", formula1=formula, allow_blank=True,
                        showErrorMessage=True, errorTitle="Not an allowed value",
                        error=prompt, promptTitle="Pick from the list", prompt=prompt)
    dv.showInputMessage = True
    ws.add_data_validation(dv)
    dv.add(f"{col_letter}2:{col_letter}{MAX_ROW}")


def highlight_missing(ws, cols):
    """Red fill on a required cell left blank when the row has any data."""
    last = ws.cell(row=1, column=len(cols)).column_letter
    for c, (_, req, _, _) in enumerate(cols, start=1):
        if not req:
            continue
        L = ws.cell(row=1, column=c).column_letter
        ws.conditional_formatting.add(
            f"{L}2:{L}{MAX_ROW}",
            FormulaRule(formula=[f'AND(COUNTA($A2:${last}2)>0,LEN(TRIM({L}2))=0)'], fill=DUP_FILL))


# ── README ───────────────────────────────────────────────────────────────────
ws = wb.active
ws.title = "README"
readme = [
    ("MooMaMaew — Word Bank Import Template", "title"),
    ("Template version 1.0 · column names and formats below are fixed. Do not rename, reorder or delete columns.", "sub"),
    ("", None),
    ("HOW TO FILL IT IN", "h"),
    ("1. Fill one row per word in the Words sheet. Pale-yellow cells are where you type.", None),
    ("2. Green headers are REQUIRED. Grey headers are optional. Hover a header to see its rules.", None),
    ("3. The grey italic rows at the top of each sheet are examples from the current app. Delete them before importing.", None),
    ("4. Lists inside one cell are separated by a pipe  |  e.g.  refrigerator | icebox   (spaces around | are ignored).", None),
    ("5. A required cell left empty turns red. A duplicate id turns red too.", None),
    ("6. Save as .xlsx and upload it in the admin: Words → Import from Excel. The file is checked first and nothing is saved until you confirm.", None),
    ("7. Re-importing is safe: words are matched by id and updated. For each word in the file, its examples, alternatives, syllables", None),
    ("    and components are replaced by what the file lists. Words not in the file are left untouched, never deleted.", None),
    ("8. Examples, ThaiAlternatives and Syllables rows must belong to a word that is in the Words sheet of the same file.", None),
    ("", None),
    ("SHEETS", "h"),
    ("Words  — one row per word. The id column is the key every other sheet refers to.", None),
    ("Examples  — example sentences. One row per sentence; word_id must match an id in Words. Shown in row order.", None),
    ("ThaiAlternatives  — Thai synonyms / alternatives, with an optional English gloss each.", None),
    ("Syllables  — each word split into syllables with its tone. Used to plan audio recordings (see below).", None),
    ("Clusters  — the topic groups. A word's clusters column must only use ids listed here.", None),
    ("Lists  — allowed values for tone and type tags. Read-only reference; ask the developer to add new values.", None),
    ("", None),
    ("ID RULES", "h"),
    ("Lowercase a–z, digits and hyphens only, e.g.  tuyen, nam-yen, kin. Unique across the whole bank. Never change an id once imported:", None),
    ("learner progress is stored against it.", None),
    ("", None),
    ("WHAT IS NOT IN THIS TEMPLATE (on purpose)", "h"),
    ("Mastery %, quiz stats, personal notes, personal synonyms and linked dictionaries belong to each learner, not to the word.", None),
    ("They are created by the app per user account and are never imported.", None),
    ("Cluster colours and layout are design settings, edited in the admin panel, not here.", None),
    ("", None),
    ("AUDIO", "h"),
    ("Audio is recorded per syllable + tone, not per word. The Syllables sheet lets us count exactly how many distinct", None),
    ("syllable/tone recordings the bank needs before studio time is booked. Whether tone-quiz decoys (the same syllable in", None),
    ("other tones, often not real words) must also be recorded is still an open decision.", None),
    ("", None),
    ("COLOUR KEY", "h"),
]
for r, (text, kind) in enumerate(readme, start=1):
    cell = ws.cell(row=r, column=1, value=text)
    if kind == "title":
        cell.font = Font(name=FONT, bold=True, size=16, color="2E7D32")
    elif kind == "sub":
        cell.font = Font(name=FONT, italic=True, color="616161")
    elif kind == "h":
        cell.font = Font(name=FONT, bold=True, size=12)
    else:
        cell.font = BODY
r = len(readme) + 1
for fill, label, font in [
    (REQ_FILL, "Required column", HEAD), (OPT_FILL, "Optional column", HEAD),
    (INPUT_FILL, "Type your data here", BODY), (DUP_FILL, "Problem: missing required value or duplicate id", BODY),
]:
    c = ws.cell(row=r, column=1, value=label)
    c.fill, c.font = fill, font
    r += 1
c = ws.cell(row=r, column=1, value="Example row (delete before import)")
c.font = EX_FONT
ws.column_dimensions["A"].width = 120

# ── Words ────────────────────────────────────────────────────────────────────
words_cols = [
    ("id", True, 14, "Stable unique key. Lowercase a-z, 0-9, hyphens. Never change after import."),
    ("thai", True, 14, "The word in Thai script, e.g. ตู้เย็น"),
    ("roman", True, 14, "Romanized pronunciation with tone marks, syllables joined by hyphens, e.g. dtûu-yen"),
    ("tone", True, 10, "Tone of the FIRST syllable: mid | low | falling | high | rising. This is what the tone quiz asks."),
    ("definition", True, 14, "The single short primary meaning, lowercase, e.g. fridge. Always accepted as a correct quiz answer."),
    ("en", False, 22, "Display gloss, may list senses, e.g. fridge, refrigerator. Defaults to definition if empty."),
    ("accepted", False, 22, "Other English answers the quiz accepts, | separated, e.g. refrigerator | the fridge"),
    ("eng_alt", False, 20, "Other English renderings shown on the word page, | separated."),
    ("explanation", False, 50, "Prose note on usage / nuance, shown after answering. Plain text."),
    ("clusters", True, 16, "Topic groups, | separated cluster ids from the Clusters sheet, e.g. general | travel"),
    ("type_tags", False, 20, "Part of speech / register, | separated, values from the Lists sheet, e.g. Noun | Common Use"),
    ("final_consonant", False, 12, "The word's ตัวสะกด as one Thai letter, e.g. น. Leave empty for an open syllable."),
    ("components", False, 24, "Ids of the shorter words this word is built from, in order, | separated, e.g. for tuyen: tu | yen. Each id must exist in Words (in this file or already imported). The reverse, longer words built from this one, is worked out automatically."),
]
words_ex = [
    ["tuyen", "ตู้เย็น", "dtûu-yen", "falling", "fridge", "fridge, refrigerator", "refrigerator | the fridge",
     "refrigerator | icebox",
     "Built from ตู้ (cabinet) + เย็น (cold) — literally a “cold cabinet”, the everyday word for the kitchen appliance.",
     "general", "Noun | Common Use", "น", "tu | yen"],
    ["yen", "เย็น", "yen", "mid", "cold", "cool / cold", "cool", "chilly | cool",
     "Describes a low temperature — of weather, an object, or a drink.",
     "general | travel", "Adjective | Common Use", "น", ""],
    ["kin", "กิน", "kin", "mid", "eat", "Eat", "to eat", "",
     "The casual verb for eating or drinking. In polite settings use ทาน or the formal รับประทาน.",
     "food", "Verb | Common Use", "น", ""],
    ["tu", "ตู้", "dtûu", "falling", "cabinet", "cabinet / cupboard", "cupboard", "cupboard | locker",
     "A boxy piece of furniture with doors or drawers for storing things.",
     "general", "Noun", "", ""],
]
ws = wb.create_sheet("Words")
build_sheet(ws, words_cols, words_ex)
add_list_validation(ws, "D", "=Lists!$A$2:$A$6", "One of: mid, low, falling, high, rising")
ws.conditional_formatting.add(f"A2:A{MAX_ROW}",
                              FormulaRule(formula=['AND(A2<>"",COUNTIF($A$2:$A$5000,A2)>1)'], fill=DUP_FILL))
highlight_missing(ws, words_cols)

# ── Examples ─────────────────────────────────────────────────────────────────
ex_cols = [
    ("word_id", True, 14, "Must match an id in the Words sheet."),
    ("thai", True, 44, "Example sentence in Thai."),
    ("en", True, 44, "English translation of the sentence."),
]
ws = wb.create_sheet("Examples")
build_sheet(ws, ex_cols, [
    ["tuyen", "ฉันหาไอศกรีมในตู้เย็นไม่เจอ", "I couldn't find the ice cream in the fridge"],
    ["tuyen", "ช่วยปิดตู้เย็นด้วย", "Please close the fridge"],
    ["kin", "กินข้าวหรือยัง", "Have you eaten yet?"],
])
add_list_validation(ws, "A", f"=Words!$A$2:$A${MAX_ROW}", "Must be an id from the Words sheet")
highlight_missing(ws, ex_cols)

# ── ThaiAlternatives ─────────────────────────────────────────────────────────
alt_cols = [
    ("word_id", True, 14, "Must match an id in the Words sheet."),
    ("thai", True, 18, "The alternative Thai word, e.g. ตู้แช่"),
    ("en", False, 24, "Optional English gloss explaining the difference, e.g. chiller, dog (formal)"),
]
ws = wb.create_sheet("ThaiAlternatives")
build_sheet(ws, alt_cols, [
    ["tuyen", "ตู้แช่", "chiller"],
    ["kin", "ทาน", ""],
    ["kin", "รับประทาน", "eat (formal)"],
])
add_list_validation(ws, "A", f"=Words!$A$2:$A${MAX_ROW}", "Must be an id from the Words sheet")
highlight_missing(ws, alt_cols)

# ── Syllables ────────────────────────────────────────────────────────────────
syl_cols = [
    ("word_id", True, 14, "Must match an id in the Words sheet."),
    ("position", True, 10, "1 for the first syllable, 2 for the second, and so on."),
    ("syllable_thai", True, 14, "The syllable in Thai script, e.g. ตู้"),
    ("roman", True, 12, "The syllable romanized with its tone mark, e.g. dtûu"),
    ("tone", True, 10, "Tone of this syllable: mid | low | falling | high | rising"),
]
ws = wb.create_sheet("Syllables")
build_sheet(ws, syl_cols, [
    ["tuyen", 1, "ตู้", "dtûu", "falling"],
    ["tuyen", 2, "เย็น", "yen", "mid"],
    ["kin", 1, "กิน", "kin", "mid"],
])
add_list_validation(ws, "A", f"=Words!$A$2:$A${MAX_ROW}", "Must be an id from the Words sheet")
add_list_validation(ws, "E", "=Lists!$A$2:$A$6", "One of: mid, low, falling, high, rising")
pos_dv = DataValidation(type="whole", operator="between", formula1="1", formula2="20",
                        showErrorMessage=True, error="A whole number from 1 to 20")
ws.add_data_validation(pos_dv)
pos_dv.add(f"B2:B{MAX_ROW}")
highlight_missing(ws, syl_cols)

# ── Clusters ─────────────────────────────────────────────────────────────────
cl_cols = [
    ("id", True, 14, "Stable unique key, lowercase a-z, 0-9, hyphens."),
    ("name", True, 18, "Display name, e.g. Travel"),
    ("icon", False, 10, "One emoji shown on the cluster orb."),
]
ws = wb.create_sheet("Clusters")
build_sheet(ws, cl_cols, [])
for r, (cid, name, icon) in enumerate(CLUSTERS, start=2):
    for c, v in enumerate((cid, name, icon), start=1):
        cell = ws.cell(row=r, column=c, value=v)
        cell.font = BODY
ws.conditional_formatting.add(f"A2:A{MAX_ROW}",
                              FormulaRule(formula=['AND(A2<>"",COUNTIF($A$2:$A$5000,A2)>1)'], fill=DUP_FILL))
highlight_missing(ws, cl_cols)
ws.cell(row=1, column=5, value="These 6 clusters exist in the app today. Add rows for new ones.").font = Font(name=FONT, italic=True, color="616161")

# ── Lists ────────────────────────────────────────────────────────────────────
ws = wb.create_sheet("Lists")
for c, (name, values) in enumerate([("tone", TONES), ("type_tags", TYPE_TAGS)], start=1):
    h = ws.cell(row=1, column=c, value=name)
    h.font, h.fill = HEAD, OPT_FILL
    ws.column_dimensions[h.column_letter].width = 16
    for r, v in enumerate(values, start=2):
        ws.cell(row=r, column=c, value=v).font = BODY
ws.cell(row=1, column=4, value="Allowed values. Ask the developer before adding a new one — the app styles each tag.").font = Font(name=FONT, italic=True, color="616161")

wb.save(OUT)
print("saved", OUT)
