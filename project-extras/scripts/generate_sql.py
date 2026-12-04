#!/usr/bin/env python3
"""Generate the finalized MySQL 8.0+ database script for PrintedByMicah.

Reads `./data/PrintedByMicah_Catalogue_Seed.xlsx` using Python's standard library
(`zipfile` + `xml.etree.ElementTree`) and emits `./database/printedbymicah_db.sql`
containing:
  1. Database initialization (`utf8mb4` / `utf8mb4_unicode_ci`)
  2. All 13 `CREATE TABLE` DDL statements in parent-before-child order
  3. Seed `INSERT` statements for the 7 Catalogue & Product tables
"""

from __future__ import annotations

import argparse
import math
import zipfile
import xml.etree.ElementTree as ET
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any


MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"s": MAIN_NS, "r": REL_NS}


DDL_SECTION = """-- Database setup
CREATE DATABASE IF NOT EXISTS printedbymicah_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE printedbymicah_db;

-- Tables (parent tables first)

-- Catalogues
CREATE TABLE CATALOGUES (
  Catalogue_ID INT AUTO_INCREMENT PRIMARY KEY,
  Catalogue_Code VARCHAR(30) NOT NULL UNIQUE,
  Catalogue_Name VARCHAR(100) NOT NULL,
  Catalogue_Description TEXT NULL,
  Banner_Image VARCHAR(255) NULL,
  Is_Active BOOLEAN NOT NULL DEFAULT TRUE,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Selections
CREATE TABLE SELECTIONS (
  Selection_ID INT AUTO_INCREMENT PRIMARY KEY,
  Catalogue_ID INT NOT NULL,
  Selection_Code VARCHAR(30) NOT NULL UNIQUE,
  Selection_Name VARCHAR(100) NOT NULL,
  Selection_Description TEXT NULL,
  Display_Image VARCHAR(255) NULL,
  Is_Active BOOLEAN NOT NULL DEFAULT TRUE,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_selection_catalogue (Selection_ID, Catalogue_ID),
  CONSTRAINT fk_selections_catalogue
    FOREIGN KEY (Catalogue_ID) REFERENCES CATALOGUES(Catalogue_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Design slots
CREATE TABLE DESIGN_SLOTS (
  Slot_ID INT AUTO_INCREMENT PRIMARY KEY,
  Slot_Name VARCHAR(60) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Designs
CREATE TABLE DESIGNS (
  Design_ID INT AUTO_INCREMENT PRIMARY KEY,
  Catalogue_ID INT NOT NULL,
  Selection_ID INT NULL,
  Slot_ID INT NULL,
  Design_Code VARCHAR(30) NOT NULL UNIQUE,
  Design_Name VARCHAR(100) NOT NULL,
  Display_Image VARCHAR(255) NOT NULL,
  Is_Active BOOLEAN NOT NULL DEFAULT TRUE,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_designs_catalogue
    FOREIGN KEY (Catalogue_ID) REFERENCES CATALOGUES(Catalogue_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_designs_selection_catalogue
    FOREIGN KEY (Selection_ID, Catalogue_ID) REFERENCES SELECTIONS(Selection_ID, Catalogue_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_designs_slot
    FOREIGN KEY (Slot_ID) REFERENCES DESIGN_SLOTS(Slot_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Merch types
CREATE TABLE MERCH_TYPES (
  Merch_Type_ID INT AUTO_INCREMENT PRIMARY KEY,
  Merch_Code VARCHAR(30) NOT NULL UNIQUE,
  Merch_Name VARCHAR(100) NOT NULL,
  Category ENUM('Accessory', 'Apparel') NOT NULL,
  Base_Price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Requires_Size_Color BOOLEAN NOT NULL DEFAULT FALSE,
  Allows_Back_Design BOOLEAN NOT NULL DEFAULT FALSE,
  Back_Design_Fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Is_Active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_merch_base_price CHECK (Base_Price >= 0),
  CONSTRAINT chk_merch_back_fee CHECK (Back_Design_Fee >= 0),
  CONSTRAINT chk_merch_back_rule CHECK (Allows_Back_Design = TRUE OR Back_Design_Fee = 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Materials
CREATE TABLE MATERIALS (
  Material_ID INT AUTO_INCREMENT PRIMARY KEY,
  Merch_Type_ID INT NOT NULL,
  Material_Name VARCHAR(100) NOT NULL,
  Size VARCHAR(20) NOT NULL DEFAULT 'STD',
  Color VARCHAR(30) NOT NULL DEFAULT 'NONE',
  Additional_Price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Stock INT NOT NULL DEFAULT 0,
  Is_Active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY uq_material_variant (Merch_Type_ID, Size, Color),
  CONSTRAINT fk_materials_merch_type
    FOREIGN KEY (Merch_Type_ID) REFERENCES MERCH_TYPES(Merch_Type_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_materials_add_price CHECK (Additional_Price >= 0),
  CONSTRAINT chk_materials_stock CHECK (Stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Variations
CREATE TABLE VARIATIONS (
  Variation_ID INT AUTO_INCREMENT PRIMARY KEY,
  Design_ID INT NOT NULL,
  Merch_Type_ID INT NOT NULL,
  Price_Override DECIMAL(10, 2) NULL DEFAULT NULL,
  Is_Active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY uq_variation_design_merch (Design_ID, Merch_Type_ID),
  CONSTRAINT fk_variations_design
    FOREIGN KEY (Design_ID) REFERENCES DESIGNS(Design_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_variations_merch_type
    FOREIGN KEY (Merch_Type_ID) REFERENCES MERCH_TYPES(Merch_Type_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_variations_override CHECK (Price_Override IS NULL OR Price_Override >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Customers
CREATE TABLE CUSTOMERS (
  Customer_ID INT AUTO_INCREMENT PRIMARY KEY,
  Google_ID VARCHAR(100) NOT NULL UNIQUE,
  Full_Name VARCHAR(100) NOT NULL,
  Email VARCHAR(150) NOT NULL UNIQUE,
  Phone_Number VARCHAR(20) NULL,
  Default_Address TEXT NULL,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cart items
CREATE TABLE CART_ITEMS (
  Cart_Item_ID INT AUTO_INCREMENT PRIMARY KEY,
  Customer_ID INT NOT NULL,
  Material_ID INT NOT NULL,
  Front_Design_ID INT NOT NULL,
  Back_Design_ID INT NULL,
  Quantity INT NOT NULL DEFAULT 1,
  Added_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_customer
    FOREIGN KEY (Customer_ID) REFERENCES CUSTOMERS(Customer_ID)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_cart_material
    FOREIGN KEY (Material_ID) REFERENCES MATERIALS(Material_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_cart_front_design
    FOREIGN KEY (Front_Design_ID) REFERENCES DESIGNS(Design_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_cart_back_design
    FOREIGN KEY (Back_Design_ID) REFERENCES DESIGNS(Design_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_cart_qty CHECK (Quantity >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Orders
CREATE TABLE ORDERS (
  Order_ID INT AUTO_INCREMENT PRIMARY KEY,
  Order_Number VARCHAR(30) NOT NULL UNIQUE,
  Customer_ID INT NOT NULL,
  Order_Status ENUM('Awaiting Shipping Fee', 'Pending Payment', 'Queued', 'In Production', 'Ready', 'Shipped', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Awaiting Shipping Fee',
  Discount_Amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Total_Amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Payment_Due_At DATETIME NULL DEFAULT NULL,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Updated_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (Customer_ID) REFERENCES CUSTOMERS(Customer_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_orders_discount CHECK (Discount_Amount >= 0),
  CONSTRAINT chk_orders_total CHECK (Total_Amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Order items
CREATE TABLE ORDER_ITEMS (
  Order_Item_ID INT AUTO_INCREMENT PRIMARY KEY,
  Order_ID INT NOT NULL,
  Material_ID INT NOT NULL,
  Front_Design_ID INT NOT NULL,
  Back_Design_ID INT NULL,
  Quantity INT NOT NULL DEFAULT 1,
  Unit_Price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Back_Design_Fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Subtotal DECIMAL(10, 2) GENERATED ALWAYS AS (Quantity * (Unit_Price + Back_Design_Fee)) STORED NOT NULL,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (Order_ID) REFERENCES ORDERS(Order_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_order_items_material
    FOREIGN KEY (Material_ID) REFERENCES MATERIALS(Material_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_order_items_front_design
    FOREIGN KEY (Front_Design_ID) REFERENCES DESIGNS(Design_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_order_items_back_design
    FOREIGN KEY (Back_Design_ID) REFERENCES DESIGNS(Design_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_order_items_qty CHECK (Quantity >= 1),
  CONSTRAINT chk_order_items_unit_price CHECK (Unit_Price >= 0),
  CONSTRAINT chk_order_items_back_fee CHECK (Back_Design_Fee >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payments
CREATE TABLE PAYMENTS (
  Payment_ID INT AUTO_INCREMENT PRIMARY KEY,
  Order_ID INT NOT NULL,
  Payment_Method ENUM('GCash', 'Bank Transfer') NOT NULL DEFAULT 'GCash',
  Amount_Paid DECIMAL(10, 2) NOT NULL,
  Reference_Number VARCHAR(100) NOT NULL UNIQUE,
  Payment_Status ENUM('Pending', 'Paid', 'Failed', 'Refunded') NOT NULL DEFAULT 'Pending',
  Paid_At DATETIME NULL,
  CONSTRAINT fk_payments_order
    FOREIGN KEY (Order_ID) REFERENCES ORDERS(Order_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_payments_amount CHECK (Amount_Paid > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Shipments
CREATE TABLE SHIPMENTS (
  Shipment_ID INT AUTO_INCREMENT PRIMARY KEY,
  Order_ID INT NOT NULL UNIQUE,
  Recipient_Name VARCHAR(100) NOT NULL,
  Recipient_Phone VARCHAR(20) NOT NULL,
  Shipping_Address TEXT NOT NULL,
  Map_Pin_Or_Notes VARCHAR(255) NULL,
  Courier ENUM('J&T Express', 'GrabExpress', 'Lalamove') NOT NULL,
  Tracking_Code VARCHAR(100) NULL,
  Tracking_URL VARCHAR(500) NULL,
  Shipping_Fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  Shipped_At DATETIME NULL,
  CONSTRAINT fk_shipments_order
    FOREIGN KEY (Order_ID) REFERENCES ORDERS(Order_ID)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_shipments_fee CHECK (Shipping_Fee >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""


def _col_index(cell_ref: str) -> int:
    col = "".join(ch for ch in cell_ref if ch.isalpha())
    idx = 0
    for ch in col:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return idx - 1


def load_xlsx_sheets(xlsx_path: Path) -> dict[str, list[dict[str, Any]]]:
    """Read all worksheets from an .xlsx file into dicts keyed by header name."""
    with zipfile.ZipFile(xlsx_path, "r") as zf:
        wb_xml = ET.fromstring(zf.read("xl/workbook.xml"))
        rels_xml = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        rid_to_target = {
            rel.attrib["Id"]: rel.attrib["Target"] for rel in rels_xml
        }

        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            sst_xml = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in sst_xml.findall(f"{{{MAIN_NS}}}si"):
                parts = [t.text or "" for t in si.iter(f"{{{MAIN_NS}}}t")]
                shared_strings.append("".join(parts))

        sheets: dict[str, list[dict[str, Any]]] = {}
        for sheet_el in wb_xml.findall(".//s:sheet", NS):
            name = sheet_el.attrib["name"]
            rid = sheet_el.attrib[f"{{{REL_NS}}}id"]
            target = rid_to_target[rid].lstrip("/")
            if not target.startswith("xl/"):
                target = f"xl/{target}"

            root = ET.fromstring(zf.read(target))
            raw_rows: list[list[Any]] = []
            for row_el in root.findall(".//s:sheetData/s:row", NS):
                row_vals: dict[int, Any] = {}
                for cell_el in row_el.findall("s:c", NS):
                    cell_type = cell_el.attrib.get("t")
                    v_el = cell_el.find("s:v", NS)
                    is_el = cell_el.find("s:is", NS)

                    val: Any = None
                    if cell_type == "s" and v_el is not None:
                        val = shared_strings[int(v_el.text)]
                    elif cell_type == "inlineStr" and is_el is not None:
                        val = "".join(
                            t.text or "" for t in is_el.iter(f"{{{MAIN_NS}}}t")
                        )
                    elif cell_type == "b" and v_el is not None:
                        val = v_el.text == "1"
                    elif v_el is not None:
                        val = v_el.text

                    row_vals[_col_index(cell_el.attrib["r"])] = val

                if row_vals:
                    max_col = max(row_vals.keys())
                    raw_rows.append([row_vals.get(i) for i in range(max_col + 1)])

            if not raw_rows:
                sheets[name] = []
                continue

            headers = [str(h).strip() for h in raw_rows[0]]
            records: list[dict[str, Any]] = []
            for r in raw_rows[1:]:
                padded = r + [None] * (len(headers) - len(r))
                if all(_is_null(v) for v in padded):
                    continue
                records.append(dict(zip(headers, padded)))
            sheets[name] = records

    return sheets


def _is_null(val: Any) -> bool:
    if val is None:
        return True
    if isinstance(val, float) and math.isnan(val):
        return True
    if isinstance(val, str) and val.strip() in {"", "nan", "NaN", "None", "NULL"}:
        return True
    return False


def sql_int(val: Any, nullable: bool = False) -> str:
    if _is_null(val):
        if nullable:
            return "NULL"
        raise ValueError("Unexpected NULL for non-nullable INT column")
    if isinstance(val, bool):
        return "1" if val else "0"
    try:
        num = Decimal(str(val).strip())
    except InvalidOperation as exc:
        raise ValueError(f"Invalid INT value: {val!r}") from exc
    return str(int(num))


def sql_bool(val: Any) -> str:
    if _is_null(val):
        raise ValueError("Unexpected NULL for non-nullable BOOLEAN column")
    if isinstance(val, bool):
        return "TRUE" if val else "FALSE"
    s = str(val).strip().lower()
    if s in {"true", "1", "1.0", "yes"}:
        return "TRUE"
    if s in {"false", "0", "0.0", "no"}:
        return "FALSE"
    raise ValueError(f"Invalid BOOLEAN value: {val!r}")


def sql_decimal(val: Any, nullable: bool = False) -> str:
    if _is_null(val):
        if nullable:
            return "NULL"
        raise ValueError("Unexpected NULL for non-nullable DECIMAL column")
    try:
        dec = Decimal(str(val).strip()).quantize(Decimal("0.01"))
    except InvalidOperation as exc:
        raise ValueError(f"Invalid DECIMAL value: {val!r}") from exc
    return f"{dec:.2f}"


def sql_str(val: Any, nullable: bool = False) -> str:
    if _is_null(val):
        if nullable:
            return "NULL"
        raise ValueError("Unexpected NULL for non-nullable string column")
    s = str(val)
    escaped = (
        s.replace("\\", "\\\\")
        .replace("\0", "\\0")
        .replace("\r", "\\r")
        .replace("\n", "\\n")
        .replace("'", "''")
    )
    return f"'{escaped}'"


def format_insert_block(
    table: str, columns: list[str], rows_sql: list[str], batch_size: int = 100
) -> list[str]:
    if not rows_sql:
        return []
    lines: list[str] = []
    cols_str = ", ".join(columns)
    for start in range(0, len(rows_sql), batch_size):
        chunk = rows_sql[start : start + batch_size]
        lines.append(f"INSERT INTO {table} ({cols_str}) VALUES")
        for idx, row in enumerate(chunk):
            suffix = ";" if idx == len(chunk) - 1 else ","
            lines.append(f"  ({row}){suffix}")
        lines.append("")
    return lines


def is_full_cartesian_variations(
    variations: list[dict[str, Any]],
    designs: list[dict[str, Any]],
    merch_types: list[dict[str, Any]],
) -> bool:
    """Return True iff VARIATIONS is an uncustomized full Cartesian product."""
    design_ids = {int(Decimal(str(d["Design_ID"]))) for d in designs}
    merch_ids = {int(Decimal(str(m["Merch_Type_ID"]))) for m in merch_types}
    expected = {(d_id, m_id) for d_id in design_ids for m_id in merch_ids}

    seen: set[tuple[int, int]] = set()
    for row in variations:
        if not _is_null(row.get("Price_Override")):
            return False
        if sql_bool(row.get("Is_Active")) != "TRUE":
            return False
        pair = (
            int(Decimal(str(row["Design_ID"]))),
            int(Decimal(str(row["Merch_Type_ID"]))),
        )
        seen.add(pair)

    return len(variations) == len(expected) and seen == expected


def generate_sql(xlsx_path: Path, output_path: Path) -> dict[str, int]:
    sheets = load_xlsx_sheets(xlsx_path)

    required_sheets = [
        "CATALOGUES",
        "SELECTIONS",
        "DESIGN_SLOTS",
        "DESIGNS",
        "MERCH_TYPES",
        "MATERIALS",
        "VARIATIONS",
    ]
    for name in required_sheets:
        if name not in sheets:
            raise KeyError(f"Missing required worksheet: {name}")

    lines: list[str] = [
        "-- PrintedByMicah MySQL 8.0+ database schema and seed data",
        f"-- Source: {xlsx_path.as_posix()}",
        "",
        "SET NAMES utf8mb4;",
        "",
        DDL_SECTION.rstrip(),
        "",
        "-- Seed data",
        "START TRANSACTION;",
        "",
    ]

    # 1. CATALOGUES
    cat_rows = [
        ", ".join(
            [
                sql_int(r["Catalogue_ID"]),
                sql_str(r["Catalogue_Code"]),
                sql_str(r["Catalogue_Name"]),
                sql_str(r["Catalogue_Description"], nullable=True),
                sql_str(r["Banner_Image"], nullable=True),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["CATALOGUES"]
    ]
    lines.append("-- Catalogues")
    lines.extend(
        format_insert_block(
            "CATALOGUES",
            [
                "Catalogue_ID",
                "Catalogue_Code",
                "Catalogue_Name",
                "Catalogue_Description",
                "Banner_Image",
                "Is_Active",
            ],
            cat_rows,
        )
    )

    # 2. SELECTIONS
    sel_rows = [
        ", ".join(
            [
                sql_int(r["Selection_ID"]),
                sql_int(r["Catalogue_ID"]),
                sql_str(r["Selection_Code"]),
                sql_str(r["Selection_Name"]),
                sql_str(r["Selection_Description"], nullable=True),
                sql_str(r["Display_Image"], nullable=True),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["SELECTIONS"]
    ]
    lines.append("-- Selections")
    lines.extend(
        format_insert_block(
            "SELECTIONS",
            [
                "Selection_ID",
                "Catalogue_ID",
                "Selection_Code",
                "Selection_Name",
                "Selection_Description",
                "Display_Image",
                "Is_Active",
            ],
            sel_rows,
        )
    )

    # 3. DESIGN_SLOTS
    slot_rows = [
        ", ".join([sql_int(r["Slot_ID"]), sql_str(r["Slot_Name"])])
        for r in sheets["DESIGN_SLOTS"]
    ]
    lines.append("-- Design slots")
    lines.extend(
        format_insert_block("DESIGN_SLOTS", ["Slot_ID", "Slot_Name"], slot_rows)
    )

    # 4. DESIGNS
    design_rows = [
        ", ".join(
            [
                sql_int(r["Design_ID"]),
                sql_int(r["Catalogue_ID"]),
                sql_int(r["Selection_ID"], nullable=True),
                sql_int(r["Slot_ID"], nullable=True),
                sql_str(r["Design_Code"]),
                sql_str(r["Design_Name"]),
                sql_str(r["Display_Image"]),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["DESIGNS"]
    ]
    lines.append("-- Designs")
    lines.extend(
        format_insert_block(
            "DESIGNS",
            [
                "Design_ID",
                "Catalogue_ID",
                "Selection_ID",
                "Slot_ID",
                "Design_Code",
                "Design_Name",
                "Display_Image",
                "Is_Active",
            ],
            design_rows,
        )
    )

    # 5. MERCH_TYPES
    merch_rows = [
        ", ".join(
            [
                sql_int(r["Merch_Type_ID"]),
                sql_str(r["Merch_Code"]),
                sql_str(r["Merch_Name"]),
                sql_str(r["Category"]),
                sql_decimal(r["Base_Price"]),
                sql_bool(r["Requires_Size_Color"]),
                sql_bool(r["Allows_Back_Design"]),
                sql_decimal(r["Back_Design_Fee"]),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["MERCH_TYPES"]
    ]
    lines.append("-- Merch types")
    lines.extend(
        format_insert_block(
            "MERCH_TYPES",
            [
                "Merch_Type_ID",
                "Merch_Code",
                "Merch_Name",
                "Category",
                "Base_Price",
                "Requires_Size_Color",
                "Allows_Back_Design",
                "Back_Design_Fee",
                "Is_Active",
            ],
            merch_rows,
        )
    )

    # 6. MATERIALS
    mat_rows = [
        ", ".join(
            [
                sql_int(r["Material_ID"]),
                sql_int(r["Merch_Type_ID"]),
                sql_str(r["Material_Name"]),
                sql_str(r["Size"]),
                sql_str(r["Color"]),
                sql_decimal(r["Additional_Price"]),
                sql_int(r["Stock"]),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["MATERIALS"]
    ]
    lines.append("-- Materials")
    lines.extend(
        format_insert_block(
            "MATERIALS",
            [
                "Material_ID",
                "Merch_Type_ID",
                "Material_Name",
                "Size",
                "Color",
                "Additional_Price",
                "Stock",
                "Is_Active",
            ],
            mat_rows,
        )
    )

    # 7. VARIATIONS
    lines.append("-- Variations")
    if is_full_cartesian_variations(
        sheets["VARIATIONS"], sheets["DESIGNS"], sheets["MERCH_TYPES"]
    ):
        lines.extend(
            [
                "INSERT INTO VARIATIONS (Design_ID, Merch_Type_ID, Price_Override, Is_Active)",
                "SELECT d.Design_ID, m.Merch_Type_ID, NULL, TRUE",
                "FROM DESIGNS d",
                "CROSS JOIN MERCH_TYPES m",
                "ORDER BY d.Design_ID, m.Merch_Type_ID;",
                "",
            ]
        )
    else:
        var_rows = [
            ", ".join(
                [
                    sql_int(r["Variation_ID"]),
                    sql_int(r["Design_ID"]),
                    sql_int(r["Merch_Type_ID"]),
                    sql_decimal(r["Price_Override"], nullable=True),
                    sql_bool(r["Is_Active"]),
                ]
            )
            for r in sheets["VARIATIONS"]
        ]
        lines.extend(
            format_insert_block(
                "VARIATIONS",
                [
                    "Variation_ID",
                    "Design_ID",
                    "Merch_Type_ID",
                    "Price_Override",
                    "Is_Active",
                ],
                var_rows,
            )
        )

    lines.append("COMMIT;")
    lines.append("")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n".join(lines), encoding="utf-8")

    return {name: len(sheets[name]) for name in required_sheets}


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate MySQL 8.0+ schema + seed SQL from Excel."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=Path("data/PrintedByMicah_Catalogue_Seed.xlsx"),
        help="Path to input Excel workbook.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("database/printedbymicah_db.sql"),
        help="Path to output SQL file.",
    )
    args = parser.parse_args()

    counts = generate_sql(args.input, args.output)
    size_bytes = args.output.stat().st_size
    print(f"Generated {args.output} ({size_bytes:,} bytes)")
    for table, count in counts.items():
        print(f"  {table}: {count} rows")


if __name__ == "__main__":
    main()
