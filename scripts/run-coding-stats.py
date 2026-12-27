"""Run from your Mac with Python 3, Playwright, Chrome and authenticated gh.

python3 -m pip install playwright
python3 scripts/run-coding-stats.py

Sign in to CSES in the temporary window if prompted. Only numeric counts
are forwarded to GitHub. This dispatches once. Enable deploy-portfolio.yml
beforehand if you want changed results published automatically.
"""
import re
import subprocess
import time

REPO = "ankit-parekh-io/resume"


def parse(key, body):
    if key == "cses":
        m = re.search(r"Statistics for\s+AnkitParekh\b.*?Solved tasks:\s*(\d+)\s*/\s*(\d+)", body, re.I | re.S)
        if m and 0 <= int(m[1]) <= int(m[2]) and int(m[2]):
            return int(m[1])
    elif key == "he":
        rows = re.findall(r"(?im)^[ \t]*([\d,]+)\s+Problems Solved[ \t]*$", body)
        if len(rows) == 1:
            return int(rows[0].replace(",", ""))


def collect(page, key, url):
    print("Checking", url, flush=True)
    page.goto(url, wait_until="domcontentloaded")
    previous = None
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        if page.url.split("?")[0].rstrip("/") == url.rstrip("/"):
            current = parse(key, page.locator("body").inner_text())
            if current is not None and current == previous:
                return current
            previous = current
        else:
            previous = None
        page.wait_for_timeout(1500)
    raise SystemExit(f"Cannot verify {key}. No workflow dispatched.")


def main():
    from playwright.sync_api import sync_playwright
    subprocess.run(["gh", "auth", "status", "--hostname", "github.com"], check=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=False)
        page = browser.new_page(locale="en-US")
        he = collect(page, "he", "https://www.hackerearth.com/@ankit77parekh/")
        cses = collect(page, "cses", "https://cses.fi/problemset/user/534472/")
        browser.close()
    subprocess.run(["gh", "workflow", "run", "update-coding-platform-stats-only.yml",
                    "--repo", REPO, "--ref", "main", "-f", f"he_solved={he}",
                    "-f", f"cses_solved={cses}"], check=True)


if __name__ == "__main__":
    main()
