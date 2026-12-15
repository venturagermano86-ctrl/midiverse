#!/usr/bin/env python3
"""Validate a Shop Reel Engine markdown pack (stdin or file)."""

from __future__ import annotations

import argparse
import re
import sys

REQUIRED_SECTIONS = [
    r"#\s*Reel pack",
    r"##\s*Offer lock",
    r"##\s*12 reel cards",
    r"##\s*30-day calendar",
    r"##\s*Filming batch plan",
]

REEL_HEADER = re.compile(r"^###\s*Reel\s+(\d+)\s*—", re.M)
BANNED_HOOKS = [
    "ciao a tutti",
    "nuovo reel",
    "seguimi per di più",
    "seguitemi",
]


def validate(text: str) -> list[str]:
    errors: list[str] = []
    for pat in REQUIRED_SECTIONS:
        if not re.search(pat, text, re.I):
            errors.append(f"Missing section matching /{pat}/")

    nums = [int(n) for n in REEL_HEADER.findall(text)]
    if len(nums) < 12:
        errors.append(f"Expected 12 reel headers, found {len(nums)}")
    elif sorted(nums)[:12] != list(range(1, 13)):
        errors.append(f"Reel numbers should be 1..12, got {nums[:12]}")

    lower = text.lower()
    for ban in BANNED_HOOKS:
        if ban in lower:
            errors.append(f"Banned phrase present: {ban!r}")

    for field in ("Hook", "Shot list", "Caption", "CTA"):
        # rough presence across cards
        if lower.count(field.lower()) < 8:
            errors.append(f"Field {field!r} appears too rarely ({lower.count(field.lower())})")

    return errors


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("path", nargs="?", help="Markdown file (default: stdin)")
    args = p.parse_args()
    text = open(args.path, encoding="utf-8").read() if args.path else sys.stdin.read()
    errors = validate(text)
    if errors:
        print("FAIL")
        for e in errors:
            print("-", e)
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
