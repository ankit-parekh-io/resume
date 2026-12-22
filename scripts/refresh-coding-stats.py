#!/usr/bin/env python3
"""Refresh the portfolio's public coding profile totals."""

import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"
CODING_DATA = ROOT / "courses" / "coding.js"
TIMEOUT = 25
USER_AGENT = "Mozilla/5.0 (compatible; portfolio-coding-stats/1.0)"


def fetch_json(url, *, method="GET", payload=None, headers=None):
    request_headers = {
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
    }
    if headers:
        request_headers.update(headers)
    body = None
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        request_headers["Content-Type"] = "application/json"
    request = Request(url, data=body, headers=request_headers, method=method)
    with urlopen(request, timeout=TIMEOUT) as response:
        return json.loads(response.read().decode("utf-8"))


def fetch_leetcode():
    data = fetch_json(
        "https://leetcode.com/graphql/",
        method="POST",
        payload={
            "query": (
                "query userProfileUserQuestionProgressV2($userSlug: String!) { "
                "userProfileUserQuestionProgressV2(userSlug: $userSlug) { "
                "numAcceptedQuestions { difficulty count } } }"
            ),
            "variables": {"userSlug": "ankit77parekh"},
        },
        headers={"Referer": "https://leetcode.com/"},
    )
    rows = data.get("data", {}).get("userProfileUserQuestionProgressV2", {}).get(
        "numAcceptedQuestions"
    )
    if not isinstance(rows, list):
        raise ValueError("LeetCode did not return accepted-problem counts.")
    counts = {str(row.get("difficulty", "")).lower(): row.get("count") for row in rows}
    result = {key: counts.get(key) for key in ("easy", "medium", "hard")}
    if any(not isinstance(value, int) or value < 0 for value in result.values()):
        raise ValueError("LeetCode returned invalid difficulty counts.")
    result["total"] = sum(result.values())
    if result["total"] == 0:
        raise ValueError("LeetCode returned zero solved problems; refusing to publish it.")
    return result


def fetch_hackerrank():
    data = fetch_json(
        "https://www.hackerrank.com/rest/hackers/ankit77parekh/badges",
        headers={"Referer": "https://www.hackerrank.com/"},
    )
    if data.get("status") is not True:
        raise ValueError("HackerRank did not return badge statistics.")
    badge = next(
        (
            row
            for row in data.get("models", [])
            if row.get("badge_type") == "problem-solving"
        ),
        None,
    )
    if badge is None:
        raise ValueError("HackerRank problem-solving badge was not found.")
    solved = badge.get("solved")
    points = badge.get("current_points")
    level = badge.get("level")
    if not isinstance(solved, int) or solved < 1:
        raise ValueError("HackerRank returned an invalid solved count.")
    if not isinstance(points, (float, int)) or points <= 0:
        raise ValueError("HackerRank returned invalid points.")
    if not isinstance(level, int) or not 0 <= level <= 5:
        raise ValueError("HackerRank returned an invalid star level.")
    return {"solved": solved, "points": points, "level": level}


def replace_once(text, pattern, replacement, label):
    result, count = re.subn(pattern, replacement, text, count=1, flags=re.DOTALL)
    if count != 1:
        raise ValueError(f"Could not update exactly one {label} in index.html (found {count}).")
    return result


def update_region(html, start_marker, end_marker, updater, label):
    start = html.find(start_marker)
    end = html.find(end_marker, start + len(start_marker)) if start >= 0 else -1
    if start < 0 or end < 0:
        raise ValueError(f"Could not find the {label} section in index.html.")
    return html[:start] + updater(html[start:end]) + html[end:]


def update_leetcode_tile(region, stats):
    region = replace_once(
        region,
        r'(aria-label="LeetCode: Solved )\d+',
        rf'\g<1>{stats["total"]}',
        "LeetCode tile label",
    )
    region = replace_once(
        region,
        r'(<span class="cs-big">)\d+(<small>solved</small>)',
        rf'\g<1>{stats["total"]}\g<2>',
        "LeetCode tile total",
    )
    for key, css_class in (("easy", "easy"), ("medium", "med"), ("hard", "hard")):
        pct = stats[key] * 100 / stats["total"]
        region = replace_once(
            region,
            rf'(<i class="{css_class}" style="width:)[^%]+%',
            rf'\g<1>{pct:.1f}%',
            f"LeetCode {key} bar",
        )
    for key, label in (("easy", "Easy"), ("medium", "Medium"), ("hard", "Hard")):
        region = replace_once(
            region,
            rf'({label} )\d+(</span>)',
            rf'\g<1>{stats[key]}\g<2>',
            f"LeetCode {label} count",
        )
    return region


def update_leetcode_modal(region, stats):
    region = replace_once(
        region, r'(<div><b>)\d+(</b><span>Solved)',
        rf'\g<1>{stats["total"]}\g<2>', "LeetCode modal total"
    )
    for key, css_class in (("easy", "easy"), ("medium", "med"), ("hard", "hard")):
        pct = stats[key] * 100 / stats["total"]
        region = replace_once(
            region,
            rf'(<i class="{css_class}" style="width:)[^%]+%',
            rf'\g<1>{pct:.1f}%',
            f"LeetCode modal {key} bar",
        )
    for key, label in (("easy", "Easy"), ("medium", "Medium"), ("hard", "Hard")):
        region = replace_once(
            region, rf'({label} )\d+(</span>)',
            rf'\g<1>{stats[key]}\g<2>', f"LeetCode modal {label} count"
        )
    return region


def format_points(points):
    return str(int(points)) if float(points).is_integer() else f"{points:.2f}".rstrip("0").rstrip(".")


def update_hackerrank_tile(region, stats):
    region = replace_once(
        region,
        r'(aria-label="HackerRank: Problem Solving )\d+(★)',
        rf'\g<1>{stats["level"]}\g<2>',
        "HackerRank tile label",
    )
    region = replace_once(
        region,
        r'(<span class="cs-big">)\d+★',
        rf'\g<1>{stats["level"]}★',
        "HackerRank tile level",
    )
    region = replace_once(
        region,
        r'(<span>Solved <b>)\d+(</b>)',
        rf'\g<1>{stats["solved"]}\g<2>',
        "HackerRank tile solved count",
    )
    return replace_once(
        region,
        r'(<span>Points <b>)[\d,]+(?:\.\d+)?(</b>)',
        rf'\g<1>{format_points(stats["points"])}\g<2>',
        "HackerRank tile points",
    )


def update_hackerrank_modal(region, stats):
    region = replace_once(
        region,
        r'(<div><b>)\d+★(</b><span>Problem Solving)',
        rf'\g<1>{stats["level"]}★\g<2>',
        "HackerRank modal level",
    )
    region = replace_once(
        region,
        r'(<div><b>)\d+(</b><span>Solved)',
        rf'\g<1>{stats["solved"]}\g<2>',
        "HackerRank modal solved count",
    )
    return replace_once(
        region,
        r'(<div><b>)[\d,]+(?:\.\d+)?(</b><span>Points)',
        rf'\g<1>{format_points(stats["points"])}\g<2>',
        "HackerRank modal points",
    )


def update_hackerrank_stars(region, stats):
    level = stats["level"]
    pattern = r'(aria-label=")\d+ of 5 stars(">)[★]+(<i>★★</i>)?'
    updated, count = re.subn(
        pattern,
        lambda match: (
            f'{match.group(1)}{level} of 5 stars{match.group(2)}'
            f'{"★" * level}{match.group(3) or ""}'
        ),
        region,
        count=1,
    )
    if count != 1:
        raise ValueError("Could not update exactly one HackerRank star label in index.html.")
    return updated


def update_gfg_tile(region, total):
    region = replace_once(
        region,
        r'(aria-label="GeeksforGeeks: Solved )\d+',
        rf'\g<1>{total}',
        "GeeksforGeeks tile label",
    )
    region = replace_once(
        region,
        r'(<span class="cs-big">)\d+(<small>solved</small></span>)',
        rf'\g<1>{total}\g<2>',
        "GeeksforGeeks tile total",
    )
    return replace_once(
        region,
        r'(<span class="cs-big">\d+<small>solved</small></span>).*',
        rf'\g<1>',
        "GeeksforGeeks stale breakdown",
    )


def update_gfg_modal(region, total):
    start = region.find('<div class="cs-metrics">')
    end = region.find('<p class="cs-actions">', start)
    if start < 0 or end < 0:
        raise ValueError("Could not locate GeeksforGeeks modal stats.")
    metrics = f'<div class="cs-metrics"><div><b>{total}</b><span>Solved</span></div></div>'
    return region[:start] + metrics + region[end:]


def update_coding_data(text, leetcode, hackerrank, gfg_total):
    text = re.sub(
        r"// Figures read from the public profiles on .*\n",
        "// Figures are refreshed with the main portfolio coding statistics.\n",
        text,
        count=1,
    )
    leet_start = text.index("      id: 'leet',")
    hr_start = text.index("      id: 'hr',", leet_start)
    gfg_start = text.index("      id: 'gfg',", hr_start)
    leet, hr, gfg = text[leet_start:hr_start], text[hr_start:gfg_start], text[gfg_start:]

    leet = replace_once(leet, r"(solved: )\d+", rf'\g<1>{leetcode["total"]}', "courses LeetCode solved")
    leet = replace_once(leet, r"(label: 'Solved', value: ')\d+", rf'\g<1>{leetcode["total"]}', "courses LeetCode metric")
    for key in ("easy", "medium", "hard"):
        leet = replace_once(leet, rf"({key}: )\d+", rf'\g<1>{leetcode[key]}', f"courses LeetCode {key}")

    hr = replace_once(hr, r"(solved: )\d+", rf'\g<1>{hackerrank["solved"]}', "courses HackerRank solved")
    hr = replace_once(hr, r"(label: 'Solved', value: ')\d+", rf'\g<1>{hackerrank["solved"]}', "courses HackerRank metric")
    hr = replace_once(hr, r"(label: 'Problem Solving', value: ')\d+★", rf'\g<1>{hackerrank["level"]}★', "courses HackerRank level")
    hr = replace_once(hr, r"(label: 'Points', value: ')[\d.]+", rf'\g<1>{format_points(hackerrank["points"])}', "courses HackerRank points")
    hr = replace_once(hr, r"(skill: 'Problem Solving', stars: )\d+", rf'\g<1>{hackerrank["level"]}', "courses HackerRank stars")
    hr = replace_once(hr, r"(title: 'Problem Solving · )\d+ stars", rf'\g<1>{hackerrank["level"]} stars', "courses HackerRank badge")

    gfg = replace_once(gfg, r"(solved: )\d+", rf'\g<1>{gfg_total}', "courses GeeksforGeeks solved")
    gfg = replace_once(
        gfg,
        r"metrics: \[[\s\S]*?\],\n(?:      //[^\n]*\n)?(?:      difficulty: \{[^}]+\},\n)?",
        f"metrics: [\n        {{ label: 'Solved', value: '{gfg_total}' }}\n      ],\n",
        "courses GeeksforGeeks metrics",
    )
    return text[:leet_start] + leet + hr + gfg


def main():
    try:
        gfg_total = int(os.environ.get("GFG_TOTAL_SOLVED", ""))
        if gfg_total < 1:
            raise ValueError("GFG_TOTAL_SOLVED must be a positive problem count.")
        leetcode = fetch_leetcode()
        hackerrank = fetch_hackerrank()
        html = INDEX.read_text(encoding="utf-8")

        html = update_region(
            html,
            '<button type="button" class="cs-tile cs-codec" data-cs-open="src:leet"',
            '</button>',
            lambda region: update_leetcode_tile(region, leetcode),
            "LeetCode tile",
        )
        html = update_region(
            html,
            '<button type="button" class="cs-tile cs-codec" data-cs-open="src:hr"',
            '</button>',
            lambda region: update_hackerrank_stars(update_hackerrank_tile(region, hackerrank), hackerrank),
            "HackerRank tile",
        )
        html = update_region(
            html,
            '<button type="button" class="cs-tile cs-codec" data-cs-open="src:gfg"',
            '</button>',
            lambda region: update_gfg_tile(region, gfg_total),
            "GeeksforGeeks tile",
        )
        html = update_region(
            html,
            '<div class="cs-src" data-cs-src="leet"',
            '<div class="cs-src" data-cs-src="hr"',
            lambda region: update_leetcode_modal(region, leetcode),
            "LeetCode details",
        )
        html = update_region(
            html,
            '<div class="cs-src" data-cs-src="hr"',
            '<div class="cs-src" data-cs-src="gfg"',
            lambda region: update_hackerrank_modal(update_hackerrank_stars(region, hackerrank), hackerrank),
            "HackerRank details",
        )
        html = update_region(
            html,
            '<div class="cs-src" data-cs-src="gfg"',
            '</div></section>',
            lambda region: update_gfg_modal(region, gfg_total),
            "GeeksforGeeks details",
        )
        total_solved = leetcode["total"] + hackerrank["solved"] + gfg_total
        html = replace_once(
            html,
            r'(<b>)\d+(</b><span>Problems solved</span>)',
            rf'\g<1>{total_solved}\g<2>',
            "problems solved total",
        )
        updated = datetime.now(timezone.utc).strftime("%d %b %Y")
        html = replace_once(
            html,
            r'(<h3 id="csCode">Problem solving <small>3 profiles)(?: · Updated [^<]+)?(</small></h3>)',
            rf'\g<1> · Updated {updated} UTC\g<2>',
            "coding stats refresh date",
        )
        coding_data = update_coding_data(CODING_DATA.read_text(encoding="utf-8"), leetcode, hackerrank, gfg_total)
        INDEX.write_text(html, encoding="utf-8")
        CODING_DATA.write_text(coding_data, encoding="utf-8")
        print(
            "Updated coding stats: "
            f"LeetCode {leetcode['total']} ({leetcode['easy']}/{leetcode['medium']}/{leetcode['hard']}), "
            f"HackerRank {hackerrank['solved']} solved, "
            f"GeeksforGeeks {gfg_total} solved."
        )
    except Exception as error:
        print(f"refresh-coding-stats: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
