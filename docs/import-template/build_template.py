"""Build the MooMaMaew word-bank import template (.xlsx).

    python build_template.py MooMaMaew-word-import-template.xlsx

Column names (English) must match backend/content/importer.py SCHEMA; all text
meant for the content team is Thai.
"""
import sys

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

OUT = sys.argv[1]
FONT = "Arial"
MAX_ROW = 5000   # validation / formatting range per sheet
INPUT_ROWS = 200  # pale-yellow rows prepared for typing (and word_thai formulas)

REQ_FILL = PatternFill("solid", fgColor="2E7D32")    # required header: dark green
OPT_FILL = PatternFill("solid", fgColor="90A4AE")    # optional header: grey-blue
AUTO_FILL = PatternFill("solid", fgColor="E3F2FD")   # filled in by a formula: pale blue
INPUT_FILL = PatternFill("solid", fgColor="FFF9C4")  # cells to fill in: pale yellow
DUP_FILL = PatternFill("solid", fgColor="FFCDD2")    # problem highlight: pale red
EX_FONT = Font(name=FONT, color="757575", italic=True)
BODY = Font(name=FONT)
AUTO_FONT = Font(name=FONT, color="1565C0")
HEAD = Font(name=FONT, bold=True, color="FFFFFF")
thin = Side(style="thin", color="CFD8DC")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)

TYPE_TAGS = ["Noun", "Verb", "Adjective", "Adverb", "Common Use", "Slang"]
CLUSTERS = [
    ("work", "Work", "💼"), ("school", "School", "🎒"), ("general", "General", "🧩"),
    ("food", "Food", "🍜"), ("travel", "Travel", "✈️"), ("family", "Family", "👨‍👩‍👧"),
]
# Formula that shows the Thai word for the id typed in column A of the same row.
WORD_THAI = '=IF($A{r}="","",IFERROR(INDEX(Words!$B$2:$B${max},MATCH($A{r},Words!$A$2:$A${max},0)),"ไม่พบเลขนี้"))'

wb = Workbook()


def build_sheet(ws, cols, examples, auto_col=None):
    """cols: (header, kind, width, note); kind is "req", "opt" or "auto" (formula)."""
    for c, (name, kind, width, note) in enumerate(cols, start=1):
        cell = ws.cell(row=1, column=c, value=name)
        cell.font = HEAD
        cell.fill = {"req": REQ_FILL, "opt": OPT_FILL, "auto": OPT_FILL}[kind]
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = BORDER
        label = {"req": "ต้องกรอก · ", "opt": "ไม่กรอกก็ได้ · ", "auto": "ขึ้นเอง ไม่ต้องพิมพ์ · "}[kind]
        cell.comment = Comment(label + note, "MooMaMaew", width=320, height=140)
        ws.column_dimensions[cell.column_letter].width = width
    for r, row in enumerate(examples, start=2):
        for c, val in enumerate(row, start=1):
            cell = ws.cell(row=r, column=c, value=val)
            cell.font = EX_FONT
            cell.border = BORDER
            cell.alignment = Alignment(vertical="top", wrap_text=True)
    for r in range(len(examples) + 2, len(examples) + 2 + INPUT_ROWS):
        for c in range(1, len(cols) + 1):
            cell = ws.cell(row=r, column=c)
            cell.fill, cell.font, cell.border = INPUT_FILL, BODY, BORDER
    if auto_col:
        for r in range(2, len(examples) + 2 + INPUT_ROWS):
            cell = ws.cell(row=r, column=auto_col, value=WORD_THAI.format(r=r, max=MAX_ROW))
            cell.fill, cell.font = AUTO_FILL, AUTO_FONT
    ws.freeze_panes = "B2"
    ws.row_dimensions[1].height = 22


def add_list_validation(ws, col_letter, formula, prompt, strict=True):
    dv = DataValidation(type="list", formula1=formula, allow_blank=True, showErrorMessage=strict,
                        errorTitle="ค่านี้ไม่อยู่ในรายการ", error=prompt, promptTitle="เลือกจากรายการ", prompt=prompt)
    dv.showInputMessage = True
    ws.add_data_validation(dv)
    dv.add(f"{col_letter}2:{col_letter}{MAX_ROW}")


def highlight_missing(ws, cols):
    """Red fill on a required cell left blank when the row has anything typed (formula columns ignored)."""
    typed = [ws.cell(row=1, column=c).column_letter for c, col in enumerate(cols, 1) if col[1] != "auto"]
    any_typed = "+".join(f'LEN(TRIM(${L}2))' for L in typed)
    for c, (_, kind, _, _) in enumerate(cols, start=1):
        if kind != "req":
            continue
        L = ws.cell(row=1, column=c).column_letter
        ws.conditional_formatting.add(
            f"{L}2:{L}{MAX_ROW}", FormulaRule(formula=[f"AND({any_typed}>0,LEN(TRIM({L}2))=0)"], fill=DUP_FILL))


def highlight_duplicates(ws, col="A"):
    ws.conditional_formatting.add(
        f"{col}2:{col}{MAX_ROW}",
        FormulaRule(formula=[f'AND({col}2<>"",COUNTIF(${col}$2:${col}${MAX_ROW},{col}2)>1)'], fill=DUP_FILL))


# ── README (ภาษาไทย) ──────────────────────────────────────────────────────────
ws = wb.active
ws.title = "README"
readme = [
    ("MooMaMaew — ไฟล์กรอกคำศัพท์", "title"),
    ("เวอร์ชัน 2 · ชื่อหัวคอลัมน์ (ภาษาอังกฤษ) ห้ามเปลี่ยน ห้ามลบ เพราะระบบอ่านจากชื่อพวกนี้", "sub"),
    ("", None),
    ("วิธีกรอก", "h"),
    ("1. กรอกคำศัพท์ในแท็บ Words บรรทัดละ 1 คำ พิมพ์ในช่องสีเหลือง", None),
    ("2. หัวคอลัมน์สีเขียว = ต้องกรอก   สีเทา = ไม่กรอกก็ได้   เอาเมาส์ชี้ที่หัวคอลัมน์จะมีคำอธิบายขึ้นมา", None),
    ("3. แถวตัวเอียงสีเทาด้านบนเป็นตัวอย่าง (ใช้เลข 901 ขึ้นไป) ลบทิ้งก่อนส่งได้เลย ถ้าไม่ได้ลบ เดี๋ยวทีมลบให้", None),
    ("4. ช่องที่ขึ้นสีแดง = ลืมกรอกช่องที่ต้องกรอก หรือใส่เลข id ซ้ำ", None),
    ("", None),
    ("เลขประจำคำ (id)", "h"),
    ("• ใส่ตัวเลขเรียงเองได้เลย 1, 2, 3, … ห้ามซ้ำกัน", None),
    ("• ใส่แล้วห้ามเปลี่ยน เพราะความคืบหน้าของผู้เรียนผูกกับเลขนี้", None),
    ("• คำที่สะกดเป็นภาษาอังกฤษเหมือนกัน เช่น ไม่ กับ ไม้ ไม่มีปัญหา เพราะแต่ละคำมีเลขของตัวเอง", None),
    ("", None),
    ("ความหมาย", "h"),
    ("• meaning_1 = ความหมายหลัก (ต้องกรอก) เป็นคำที่โชว์ในแอป", None),
    ("• meaning_2 และ meaning_3 = ความหมายอื่นถ้ามี   ช่องละ 1 ความหมาย", None),
    ("• ผู้เรียนพิมพ์ตอบตรงกับช่องไหนก็ได้ นับว่าถูกหมด", None),
    ("", None),
    ("หมวด และช่องที่ใส่ได้หลายค่า", "h"),
    ("• clusters = หมวดของคำ ใช้รหัสจากแท็บ Clusters เช่น food   ถ้าอยู่หลายหมวดให้คั่นด้วย |  เช่น  general | travel", None),
    ("• type_tags และ components ก็คั่นด้วย | เหมือนกัน", None),
    ("", None),
    ("แท็บอื่น ๆ", "h"),
    ("Examples = ประโยคตัวอย่าง   ThaiAlternatives = คำไทยที่ใช้แทนกันได้", None),
    ("• ใส่เลขคำในช่อง word_id แล้วช่อง word_thai (สีฟ้า) จะขึ้นคำไทยให้เอง ใช้เช็กว่าใส่เลขถูกคำไหม", None),
    ("• ถ้าขึ้นว่า \"ไม่พบเลขนี้\" แปลว่ายังไม่มีเลขนั้นในแท็บ Words", None),
    ("Clusters = รายชื่อหมวด เพิ่มหมวดใหม่ได้ที่นี่   Lists = ค่าที่ใช้ได้ของ type_tags (อยากเพิ่มบอกทีมก่อน)", None),
    ("", None),
    ("ส่งไฟล์", "h"),
    ("• บันทึกเป็น .xlsx แล้วส่งมา   ถ้ากรอกใน Google Sheets: ไฟล์ → ดาวน์โหลด → Microsoft Excel (.xlsx)", None),
    ("• ระบบตรวจไฟล์ให้ก่อน ถ้ามีจุดผิด จะบอกว่าแถวไหน ช่องไหน และยังไม่บันทึกอะไรจนกว่าจะผ่านหมด", None),
    ("• ส่งไฟล์ซ้ำได้ ระบบจับคู่ตามเลข id = แก้คำเดิม ไม่สร้างซ้ำ   คำที่ไม่อยู่ในไฟล์จะไม่ถูกลบ", None),
    ("", None),
    ("ไม่ต้องใส่ในไฟล์นี้", "h"),
    ("• เปอร์เซ็นต์ความจำ, สถิติ, โน้ตส่วนตัว — ระบบสร้างให้ผู้เรียนแต่ละคนเอง", None),
    ("• เสียง — อัดคำละ 1 ไฟล์ แล้วอัปโหลดทีหลังในหน้าแอดมิน", None),
    ("• สีและหน้าตาของหมวด — ตั้งในหน้าแอดมิน", None),
    ("", None),
    ("สีในไฟล์", "h"),
]
for r, (text, kind) in enumerate(readme, start=1):
    cell = ws.cell(row=r, column=1, value=text)
    cell.font = {"title": Font(name=FONT, bold=True, size=16, color="2E7D32"),
                 "sub": Font(name=FONT, italic=True, color="616161"),
                 "h": Font(name=FONT, bold=True, size=12)}.get(kind, BODY)
r = len(readme) + 1
for fill, label, font in [
    (REQ_FILL, "หัวคอลัมน์ที่ต้องกรอก", HEAD), (OPT_FILL, "หัวคอลัมน์ที่ไม่กรอกก็ได้", HEAD),
    (INPUT_FILL, "ช่องสำหรับพิมพ์", BODY), (AUTO_FILL, "ขึ้นเอง ไม่ต้องพิมพ์", AUTO_FONT),
    (DUP_FILL, "มีปัญหา: ลืมกรอก หรือเลข id ซ้ำ", BODY),
]:
    c = ws.cell(row=r, column=1, value=label)
    c.fill, c.font = fill, font
    r += 1
ws.cell(row=r, column=1, value="แถวตัวอย่าง (ลบก่อนส่งได้)").font = EX_FONT
ws.column_dimensions["A"].width = 110

# ── Words ────────────────────────────────────────────────────────────────────
words_cols = [
    ("id", "req", 8, "เลขประจำคำ ใส่เรียงเอง 1, 2, 3, … ห้ามซ้ำ ใส่แล้วห้ามเปลี่ยน"),
    ("thai", "req", 14, "คำภาษาไทย เช่น ตู้เย็น"),
    ("meaning_1", "req", 16, "ความหมายหลัก (ภาษาอังกฤษ) โชว์ในแอป และนับเป็นคำตอบที่ถูก เช่น fridge"),
    ("meaning_2", "opt", 16, "ความหมายอื่น (ถ้ามี) นับเป็นคำตอบที่ถูกด้วย ช่องละ 1 ความหมาย"),
    ("meaning_3", "opt", 16, "ความหมายอื่น (ถ้ามี) นับเป็นคำตอบที่ถูกด้วย ช่องละ 1 ความหมาย"),
    ("clusters", "req", 16, "หมวด ใช้รหัสจากแท็บ Clusters เช่น food   หลายหมวดคั่นด้วย | เช่น general | travel"),
    ("explanation", "opt", 50, "คำอธิบายการใช้คำ โชว์หลังผู้เรียนตอบ"),
    ("type_tags", "opt", 20, "ชนิดคำ ค่าจากแท็บ Lists คั่นด้วย | เช่น Noun | Common Use"),
    ("eng_alt", "opt", 20, "คำแปลอังกฤษแบบอื่นที่โชว์ในหน้าคำศัพท์ (ไม่นับเป็นคำตอบ) คั่นด้วย |"),
    ("final_consonant", "opt", 12, "ตัวสะกด 1 ตัว เช่น น   คำที่ไม่มีตัวสะกดเว้นว่าง"),
    ("components", "opt", 18, "ถ้าคำนี้ประกอบจากคำสั้น ๆ ใส่เลข id ของคำเหล่านั้นตามลำดับ คั่นด้วย | "
                              "เช่น ตู้เย็น = ตู้ | เย็น → 901 | 902   คำเหล่านั้นต้องมีในแท็บ Words ด้วย"),
]
words_ex = [
    [901, "ตู้", "cabinet", "cupboard", "", "general", "A boxy piece of furniture with doors for storing things.",
     "Noun", "cupboard | locker", "", ""],
    [902, "เย็น", "cold", "cool", "", "general | travel", "Describes a low temperature — of weather, an object, or a drink.",
     "Adjective | Common Use", "chilly", "น", ""],
    [903, "ตู้เย็น", "fridge", "refrigerator", "the fridge", "general",
     "Built from ตู้ (cabinet) + เย็น (cold) — literally a “cold cabinet”.", "Noun | Common Use", "icebox", "น",
     "901 | 902"],
    [904, "กิน", "eat", "to eat", "", "food", "The casual verb for eating. In polite settings use ทาน.",
     "Verb | Common Use", "", "น", ""],
    [905, "ไม่", "no", "not", "", "general", "Put before a verb or adjective to make it negative.", "Common Use",
     "", "", ""],
    [906, "ไม้", "wood", "", "", "general", "Spelled like ไม่ in English letters but a different word and tone.",
     "Noun", "timber", "", ""],
]
ws = wb.create_sheet("Words")
build_sheet(ws, words_cols, words_ex)
highlight_duplicates(ws)
highlight_missing(ws, words_cols)

# ── Examples ─────────────────────────────────────────────────────────────────
ex_cols = [
    ("word_id", "req", 10, "เลข id ของคำในแท็บ Words"),
    ("word_thai", "auto", 14, "คำไทยของเลขที่ใส่ ใช้เช็กว่าใส่เลขถูกคำ (ระบบไม่ได้บันทึกช่องนี้)"),
    ("thai", "req", 44, "ประโยคตัวอย่างภาษาไทย"),
    ("en", "req", 44, "คำแปลภาษาอังกฤษของประโยค"),
]
ws = wb.create_sheet("Examples")
build_sheet(ws, ex_cols, [
    [903, None, "ฉันหาไอศกรีมในตู้เย็นไม่เจอ", "I couldn't find the ice cream in the fridge"],
    [903, None, "ช่วยปิดตู้เย็นด้วย", "Please close the fridge"],
    [904, None, "กินข้าวหรือยัง", "Have you eaten yet?"],
    [906, None, "โต๊ะตัวนี้ทำจากไม้", "This table is made of wood"],
], auto_col=2)
add_list_validation(ws, "A", f"=Words!$A$2:$A${MAX_ROW}", "เลือกเลข id จากแท็บ Words", strict=False)
highlight_missing(ws, ex_cols)

# ── ThaiAlternatives ─────────────────────────────────────────────────────────
alt_cols = [
    ("word_id", "req", 10, "เลข id ของคำในแท็บ Words"),
    ("word_thai", "auto", 14, "คำไทยของเลขที่ใส่ ใช้เช็กว่าใส่เลขถูกคำ (ระบบไม่ได้บันทึกช่องนี้)"),
    ("thai", "req", 18, "คำไทยที่ใช้แทนกันได้ เช่น ตู้แช่"),
    ("en", "opt", 24, "อธิบายความต่างเป็นภาษาอังกฤษ เช่น chiller, eat (formal)"),
]
ws = wb.create_sheet("ThaiAlternatives")
build_sheet(ws, alt_cols, [
    [903, None, "ตู้แช่", "chiller"],
    [904, None, "ทาน", ""],
    [904, None, "รับประทาน", "eat (formal)"],
], auto_col=2)
add_list_validation(ws, "A", f"=Words!$A$2:$A${MAX_ROW}", "เลือกเลข id จากแท็บ Words", strict=False)
highlight_missing(ws, alt_cols)

# ── Clusters ─────────────────────────────────────────────────────────────────
cl_cols = [
    ("id", "req", 14, "รหัสหมวด ภาษาอังกฤษตัวเล็ก ตัวเลข หรือ - เท่านั้น เช่น food"),
    ("name", "req", 18, "ชื่อหมวดที่โชว์ในแอป เช่น Travel"),
    ("icon", "opt", 10, "อีโมจิ 1 ตัว"),
]
ws = wb.create_sheet("Clusters")
build_sheet(ws, cl_cols, [])
for r, row in enumerate(CLUSTERS, start=2):
    for c, v in enumerate(row, start=1):
        ws.cell(row=r, column=c, value=v).font = BODY
highlight_duplicates(ws)
highlight_missing(ws, cl_cols)
ws.cell(row=1, column=5, value="6 หมวดนี้มีในแอปแล้ว เพิ่มหมวดใหม่ได้ที่แถวถัดไป").font = Font(name=FONT, italic=True, color="616161")

# ── Lists ────────────────────────────────────────────────────────────────────
ws = wb.create_sheet("Lists")
h = ws.cell(row=1, column=1, value="type_tags")
h.font, h.fill = HEAD, OPT_FILL
ws.column_dimensions["A"].width = 16
for r, v in enumerate(TYPE_TAGS, start=2):
    ws.cell(row=r, column=1, value=v).font = BODY
ws.cell(row=1, column=3, value="ค่าที่ใช้ได้ในช่อง type_tags   อยากเพิ่มค่าใหม่ บอกทีมก่อน เพราะแอปต้องตั้งสีให้แต่ละค่า").font = Font(name=FONT, italic=True, color="616161")

wb.save(OUT)
print("saved", OUT)
