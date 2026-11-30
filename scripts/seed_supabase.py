#!/usr/bin/env python3
"""Generate PostgreSQL / Supabase seed SQL from PrintedByMicah_Catalogue_Seed.xlsx.

Reads `./data/PrintedByMicah_Catalogue_Seed.xlsx` using Python's standard library
and emits `./supabase/seed.sql` for:
  - 4 catalogues
  - 67 selections
  - 6 design_slots
  - 432 designs
  - 6 merch_types
  - 75 materials (Stock = 50)
  - 2,592 variations (via CROSS JOIN)
"""

from __future__ import annotations

import argparse
from decimal import Decimal
from pathlib import Path
from typing import Any

from generate_sql import (
    _is_null,
    format_insert_block,
    is_full_cartesian_variations,
    load_xlsx_sheets,
    sql_bool,
    sql_decimal,
    sql_int,
)


def pg_str(val: Any, nullable: bool = False) -> str:
    """Escape a string literal for PostgreSQL (standard_conforming_strings = on)."""
    if _is_null(val):
        if nullable:
            return "NULL"
        raise ValueError("Unexpected NULL for non-nullable string column")
    s = str(val)
    if "\n" in s or "\r" in s or "\0" in s:
        escaped = (
            s.replace("\\", "\\\\")
            .replace("\0", "")
            .replace("\r", "\\r")
            .replace("\n", "\\n")
            .replace("'", "''")
        )
        return f"E'{escaped}'"
    return "'" + s.replace("'", "''") + "'"


def generate_supabase_seed(xlsx_path: Path, output_path: Path) -> dict[str, int]:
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
        "-- ============================================================================",
        "-- PrintedByMicah PostgreSQL / Supabase Seed Script",
        f"-- Generated from: {xlsx_path.as_posix()}",
        "-- ============================================================================",
        "BEGIN;",
        "",
    ]

    # 1. catalogues
    cat_rows = [
        ", ".join(
            [
                sql_int(r["Catalogue_ID"]),
                pg_str(r["Catalogue_Code"]),
                pg_str(r["Catalogue_Name"]),
                pg_str(r["Catalogue_Description"], nullable=True),
                pg_str(r["Banner_Image"], nullable=True),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["CATALOGUES"]
    ]
    lines.append("-- 1. catalogues")
    lines.extend(
        format_insert_block(
            "public.catalogues",
            [
                "catalogue_id",
                "catalogue_code",
                "catalogue_name",
                "catalogue_description",
                "banner_image",
                "is_active",
            ],
            cat_rows,
        )
    )

    # 2. selections
    sel_rows = [
        ", ".join(
            [
                sql_int(r["Selection_ID"]),
                sql_int(r["Catalogue_ID"]),
                pg_str(r["Selection_Code"]),
                pg_str(r["Selection_Name"]),
                pg_str(r["Selection_Description"], nullable=True),
                pg_str(r["Display_Image"], nullable=True),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["SELECTIONS"]
    ]
    lines.append("-- 2. selections")
    lines.extend(
        format_insert_block(
            "public.selections",
            [
                "selection_id",
                "catalogue_id",
                "selection_code",
                "selection_name",
                "selection_description",
                "display_image",
                "is_active",
            ],
            sel_rows,
        )
    )

    # 3. design_slots
    slot_rows = [
        ", ".join([sql_int(r["Slot_ID"]), pg_str(r["Slot_Name"])])
        for r in sheets["DESIGN_SLOTS"]
    ]
    lines.append("-- 3. design_slots")
    lines.extend(
        format_insert_block("public.design_slots", ["slot_id", "slot_name"], slot_rows)
    )

    # 4. designs
    design_rows = [
        ", ".join(
            [
                sql_int(r["Design_ID"]),
                sql_int(r["Catalogue_ID"]),
                sql_int(r["Selection_ID"], nullable=True),
                sql_int(r["Slot_ID"], nullable=True),
                pg_str(r["Design_Code"]),
                pg_str(r["Design_Name"]),
                pg_str(r["Display_Image"]),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["DESIGNS"]
    ]
    lines.append("-- 4. designs")
    lines.extend(
        format_insert_block(
            "public.designs",
            [
                "design_id",
                "catalogue_id",
                "selection_id",
                "slot_id",
                "design_code",
                "design_name",
                "display_image",
                "is_active",
            ],
            design_rows,
        )
    )

    # 5. merch_types
    merch_rows = [
        ", ".join(
            [
                sql_int(r["Merch_Type_ID"]),
                pg_str(r["Merch_Code"]),
                pg_str(r["Merch_Name"]),
                pg_str(r["Category"]),
                sql_decimal(r["Base_Price"]),
                sql_bool(r["Requires_Size_Color"]),
                sql_bool(r["Allows_Back_Design"]),
                sql_decimal(r["Back_Design_Fee"]),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["MERCH_TYPES"]
    ]
    lines.append("-- 5. merch_types")
    lines.extend(
        format_insert_block(
            "public.merch_types",
            [
                "merch_type_id",
                "merch_code",
                "merch_name",
                "category",
                "base_price",
                "requires_size_color",
                "allows_back_design",
                "back_design_fee",
                "is_active",
            ],
            merch_rows,
        )
    )

    # 6. materials
    mat_rows = [
        ", ".join(
            [
                sql_int(r["Material_ID"]),
                sql_int(r["Merch_Type_ID"]),
                pg_str(r["Material_Name"]),
                pg_str(r["Size"]),
                pg_str(r["Color"]),
                sql_decimal(r["Additional_Price"]),
                sql_int(r["Stock"]),
                sql_bool(r["Is_Active"]),
            ]
        )
        for r in sheets["MATERIALS"]
    ]
    lines.append("-- 6. materials")
    lines.extend(
        format_insert_block(
            "public.materials",
            [
                "material_id",
                "merch_type_id",
                "material_name",
                "size",
                "color",
                "additional_price",
                "stock",
                "is_active",
            ],
            mat_rows,
        )
    )

    # 7. variations (2,592 rows via CROSS JOIN)
    lines.append("-- 7. variations")
    if is_full_cartesian_variations(
        sheets["VARIATIONS"], sheets["DESIGNS"], sheets["MERCH_TYPES"]
    ):
        lines.extend(
            [
                "INSERT INTO public.variations (design_id, merch_type_id, price_override, is_active)",
                "SELECT d.design_id, m.merch_type_id, NULL, TRUE",
                "FROM public.designs d",
                "CROSS JOIN public.merch_types m",
                "ORDER BY d.design_id, m.merch_type_id;",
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
                "public.variations",
                [
                    "variation_id",
                    "design_id",
                    "merch_type_id",
                    "price_override",
                    "is_active",
                ],
                var_rows,
            )
        )

    # Reset IDENTITY sequences after explicit ID inserts
    lines.extend(
        [
            "-- Reset identity sequences to MAX(id)",
            "SELECT setval(pg_get_serial_sequence('public.catalogues', 'catalogue_id'), COALESCE((SELECT MAX(catalogue_id) FROM public.catalogues), 1));",
            "SELECT setval(pg_get_serial_sequence('public.selections', 'selection_id'), COALESCE((SELECT MAX(selection_id) FROM public.selections), 1));",
            "SELECT setval(pg_get_serial_sequence('public.design_slots', 'slot_id'), COALESCE((SELECT MAX(slot_id) FROM public.design_slots), 1));",
            "SELECT setval(pg_get_serial_sequence('public.designs', 'design_id'), COALESCE((SELECT MAX(design_id) FROM public.designs), 1));",
            "SELECT setval(pg_get_serial_sequence('public.merch_types', 'merch_type_id'), COALESCE((SELECT MAX(merch_type_id) FROM public.merch_types), 1));",
            "SELECT setval(pg_get_serial_sequence('public.materials', 'material_id'), COALESCE((SELECT MAX(material_id) FROM public.materials), 1));",
            "SELECT setval(pg_get_serial_sequence('public.variations', 'variation_id'), COALESCE((SELECT MAX(variation_id) FROM public.variations), 1));",
            "",
            "COMMIT;",
            "",
        ]
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n".join(lines), encoding="utf-8")

    return {name: len(sheets[name]) for name in required_sheets}


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate PostgreSQL / Supabase seed.sql from Excel."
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
        default=Path("supabase/seed.sql"),
        help="Path to output SQL file.",
    )
    args = parser.parse_args()

    counts = generate_supabase_seed(args.input, args.output)
    size_bytes = args.output.stat().st_size
    print(f"Generated {args.output} ({size_bytes:,} bytes)")
    for table, count in counts.items():
        print(f"  {table.lower()}: {count} rows")


if __name__ == "__main__":
    main()
