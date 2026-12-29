"""Black-box acceptance & browser verification suite for TeamForge (R1-R4).

Runs against the production Vite preview bundle + FastAPI backend using
headless Microsoft Edge + Playwright CDP without modifying any application
or backend source files.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, Page, sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[1]
FRONTEND_DIR = ROOT_DIR / "frontend"
BACKEND_DIR = ROOT_DIR / "backend"
DEFAULT_EDGE_PATHS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
]


def find_browser_executable() -> str:
    env_path = os.environ.get("TEAMFORGE_BROWSER_EXE", "").strip()
    if env_path and Path(env_path).exists():
        return env_path
    for candidate in DEFAULT_EDGE_PATHS:
        if Path(candidate).exists():
            return candidate
    raise FileNotFoundError(
        "No Chromium/Edge executable found. Set TEAMFORGE_BROWSER_EXE."
    )


def wait_for_http(url: str, timeout_s: float = 20.0) -> None:
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    deadline = time.time() + timeout_s
    last_err: Exception | None = None
    while time.time() < deadline:
        try:
            with opener.open(url, timeout=1.5) as resp:
                if resp.status < 500:
                    return
        except Exception as err:  # noqa: BLE001
            last_err = err
            time.sleep(0.25)
    raise RuntimeError(f"Server at {url} did not become ready: {last_err}")


def launch_cdp_browser(exe_path: str) -> tuple[subprocess.Popen[bytes], str, str]:
    profile_dir = tempfile.mkdtemp(prefix="teamforge_edge_")
    env = os.environ.copy()
    env["NO_PROXY"] = "127.0.0.1,localhost"
    env["no_proxy"] = "127.0.0.1,localhost"
    proc = subprocess.Popen(
        [
            exe_path,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--remote-debugging-port=0",
            "--remote-allow-origins=*",
            "--proxy-bypass-list=127.0.0.1;localhost",
            f"--user-data-dir={profile_dir}",
            "about:blank",
        ],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    ws_url = ""
    deadline = time.time() + 15.0
    assert proc.stderr is not None
    while time.time() < deadline:
        line = proc.stderr.readline().decode(errors="ignore")
        if not line and proc.poll() is not None:
            break
        match = re.search(r"(ws://\S+)", line)
        if match:
            ws_url = match.group(1)
            break
    if not ws_url:
        proc.terminate()
        shutil.rmtree(profile_dir, ignore_errors=True)
        raise RuntimeError("Failed to obtain DevTools WebSocket URL from headless browser.")
    return proc, ws_url, profile_dir


def assert_cond(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(msg)


def run_acceptance_checks(page: Page, base_url: str) -> list[str]:
    results: list[str] = []
    console_errors: list[str] = []
    page_errors: list[str] = []
    offline_font_requests: list[str] = []

    def on_request_failed(req: Any) -> None:
        url = req.url or ""
        if "fonts.googleapis.com" in url or "fonts.gstatic.com" in url:
            offline_font_requests.append(f"{url} ({req.failure})")
        else:
            console_errors.append(f"Request failed: {url} ({req.failure})")

    def on_console(msg: Any) -> None:
        if msg.type != "error":
            return
        text = msg.text or ""
        if "ERR_NAME_NOT_RESOLVED" in text and offline_font_requests:
            return
        console_errors.append(text)

    page.on("requestfailed", on_request_failed)
    page.on("console", on_console)
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    page.goto(base_url, wait_until="networkidle", timeout=30000)
    page.wait_for_timeout(800)

    # 1. Visual system, typography & layout guardrails (R2, R3)
    theme_info = page.evaluate(
        """async () => {
            await document.fonts.ready;
            const fonts = Array.from(document.fonts).map(f => f.family.replace(/['"]/g, ''));
            const rootStyle = getComputedStyle(document.documentElement);
            const bodyStyle = getComputedStyle(document.body);
            const htmlOverflowX = getComputedStyle(document.documentElement).overflowX;
            const bodyOverflowX = bodyStyle.overflowX;
            const h1 = document.querySelector('#hero h1');
            const h1Font = h1 ? getComputedStyle(h1).fontFamily : '';
            return {
                fonts: Array.from(new Set(fonts)),
                kitBg: rootStyle.getPropertyValue('--kit-bg').trim().toUpperCase(),
                kitFg: rootStyle.getPropertyValue('--kit-fg').trim().toUpperCase(),
                kitMuted: rootStyle.getPropertyValue('--kit-muted').trim().toUpperCase(),
                kitAccent: rootStyle.getPropertyValue('--kit-accent').trim().toUpperCase(),
                kitLeaf: rootStyle.getPropertyValue('--kit-leaf').trim().toUpperCase(),
                bodyBg: bodyStyle.backgroundColor,
                bodyFont: bodyStyle.fontFamily,
                h1Font,
                htmlOverflowX,
                bodyOverflowX,
                heroText: document.querySelector('#hero')?.innerText || '',
                heroCanvases: document.querySelectorAll('#hero canvas').length,
                hasMatchCard: Boolean(document.querySelector('#hero .hero-parallax-card')),
            };
        }"""
    )

    assert_cond(
        "BUILD ECOSYSTEMS" in theme_info["heroText"].upper()
        and "NOT CLONES" in theme_info["heroText"].upper(),
        f"Hero headline missing expected copy. Got: {theme_info['heroText'][:200]!r}",
    )
    assert_cond(theme_info["heroCanvases"] >= 2, f"Expected >=2 canvases in Hero (WebGL + particles), got {theme_info['heroCanvases']}")
    assert_cond(theme_info["hasMatchCard"], "Hero missing floating .hero-parallax-card preview.")
    assert_cond(theme_info["kitBg"] == "#0B1410", f"Expected --kit-bg #0B1410, got {theme_info['kitBg']!r}")
    assert_cond(theme_info["kitFg"] == "#F2EFE9", f"Expected --kit-fg #F2EFE9, got {theme_info['kitFg']!r}")
    assert_cond(theme_info["kitMuted"] == "#9BB0A3", f"Expected --kit-muted #9BB0A3, got {theme_info['kitMuted']!r}")
    assert_cond(theme_info["kitAccent"] == "#E5A93C", f"Expected --kit-accent #E5A93C, got {theme_info['kitAccent']!r}")
    assert_cond(theme_info["kitLeaf"] == "#4ADE80", f"Expected --kit-leaf #4ADE80, got {theme_info['kitLeaf']!r}")
    assert_cond(
        "Instrument Serif" in theme_info["h1Font"] or "Instrument Serif" in " ".join(theme_info["fonts"]),
        f"Instrument Serif font not applied/loaded. h1Font={theme_info['h1Font']!r}, loaded={theme_info['fonts']}",
    )
    assert_cond(
        "Plus Jakarta Sans" in theme_info["bodyFont"] or "Plus Jakarta Sans" in " ".join(theme_info["fonts"]),
        f"Plus Jakarta Sans font not applied/loaded. bodyFont={theme_info['bodyFont']!r}",
    )
    assert_cond(
        theme_info["htmlOverflowX"] != "hidden" and theme_info["bodyOverflowX"] != "hidden",
        f"overflow-x must not be 'hidden' for ScrollTrigger pin! html={theme_info['htmlOverflowX']}, body={theme_info['bodyOverflowX']}",
    )
    results.append(
        f"PASS: R2/R3 Hero (canvases={theme_info['heroCanvases']}), typography (Instrument Serif + Plus Jakarta Sans), organic palette tokens, overflow-x={theme_info['bodyOverflowX']}"
    )

    # 2. Section 00 Pinned Mycelium Scrollytelling (R3, R4)
    pin_check = page.evaluate(
        """() => {
            const story = document.querySelector('#story');
            const spacer = story?.closest('.pin-spacer');
            const paths = Array.from(document.querySelectorAll('#story .mycelium-tendril-path'));
            const initialOffsets = paths.map(p => parseFloat(getComputedStyle(p).strokeDashoffset || '0'));
            const initialCounter = parseInt(document.querySelector('#story .story-counter')?.textContent || '0', 10);
            return {
                hasStory: Boolean(story),
                hasPinSpacer: Boolean(spacer),
                storyText: story?.innerText || '',
                pathCount: paths.length,
                initialOffsets,
                initialCounter,
            };
        }"""
    )
    assert_cond(pin_check["hasStory"], "Section #story not found.")
    assert_cond(pin_check["hasPinSpacer"], "Section #story is not wrapped by GSAP .pin-spacer (pin: true missing).")
    assert_cond(
        "MYCELIUM" in pin_check["storyText"].upper(),
        f"Section #story missing Mycelium Connection narrative: {pin_check['storyText'][:200]!r}",
    )
    assert_cond(
        "50%" in pin_check["storyText"] and "25%" in pin_check["storyText"],
        "Section #story missing 50% / 25% / 25% rubric labels.",
    )
    assert_cond(pin_check["pathCount"] >= 2, f"Expected >=2 animated .mycelium-tendril-path elements in #story, got {pin_check['pathCount']}")
    assert_cond(
        all(abs(o - 1.0) < 0.05 for o in pin_check["initialOffsets"]),
        f"Expected initial .mycelium-tendril-path strokeDashoffset near 1.0 before scroll, got {pin_check['initialOffsets']}",
    )

    story_bounds = page.evaluate(
        """() => {
            const spacer = document.querySelector('#story').closest('.pin-spacer');
            const rect = spacer.getBoundingClientRect();
            return { top: rect.top + window.scrollY, height: rect.height };
        }"""
    )
    for frac in (0.15, 0.45, 0.75, 0.95):
        target_y = story_bounds["top"] + story_bounds["height"] * frac
        page.evaluate(f"window.scrollTo(0, {target_y})")
        page.wait_for_timeout(250)

    mid_story_state = page.evaluate(
        """() => {
            const paths = Array.from(document.querySelectorAll('#story .mycelium-tendril-path'));
            const offsets = paths.map(p => parseFloat(getComputedStyle(p).strokeDashoffset || '0'));
            const counter = parseInt(document.querySelector('#story .story-counter')?.textContent || '0', 10);
            const warroomBg = getComputedStyle(document.querySelector('#warroom')).backgroundColor;
            return { offsets, counter, warroomBg };
        }"""
    )
    assert_cond(
        mid_story_state["counter"] >= 50 and mid_story_state["counter"] > pin_check["initialCounter"],
        f"Pinned Section 00 counter did not progress on scroll: initial={pin_check['initialCounter']}, after={mid_story_state['counter']}",
    )
    assert_cond(
        len(mid_story_state["offsets"]) == pin_check["pathCount"]
        and all(abs(o) < 0.2 for o in mid_story_state["offsets"]),
        f"SVG mycelium paths did not draw down to completion on scroll: initial={pin_check['initialOffsets']}, after={mid_story_state['offsets']}",
    )
    assert_cond(
        mid_story_state["warroomBg"] not in ("rgb(13, 12, 16)", "rgb(9, 9, 11)"),
        f"WarRoom still uses brutalist background {mid_story_state['warroomBg']}",
    )
    results.append(
        f"PASS: R3/R4 Section 00 pinned scroll choreography (counter {pin_check['initialCounter']}%->{mid_story_state['counter']}%, {pin_check['pathCount']} tendril paths drawn 1.0->0.0)"
    )

    # 3. 01 Builder Dossier edit & immediate sync (R1)
    page.locator("#profile").scroll_into_view_if_needed()
    page.fill("#builder-name", "Aanya Verma")
    page.select_option("#builder-state", "Karnataka")
    page.select_option("#builder-city", "Bengaluru")
    page.fill("#builder-area", "Indiranagar Hub")
    page.locator("#profile button", has_text="Remote").click()
    page.locator("#profile button", has_text="Aiming to Win").click()
    page.fill("#builder-github", "https://github.com/aanyaverma")
    page.fill("#builder-portfolio", "https://aanya.dev")

    header_text = page.locator("header").inner_text()
    assert_cond("Aanya Verma" in header_text, f"Header did not sync draft name: {header_text!r}")

    page.locator("#profile button[type='submit']").click()
    page.wait_for_timeout(600)
    assert_cond(
        "Aanya Verma" in page.locator("header").inner_text(),
        "Header did not retain saved builder name after submit.",
    )
    results.append("PASS: R1 01 Builder Dossier edit & immediate navbar sync")

    # 4. 05 War Room joined-only filtering & 02 Squad Join switcher (R1)
    warroom_text_initial = page.locator("#warroom").inner_text()
    assert_cond(
        "YOUR JOINED SQUAD WAR ROOMS (1)" in warroom_text_initial.upper(),
        f"Expected seeded builder to see only 1 joined War Room (not all 6). Got: {warroom_text_initial[:300]!r}",
    )

    page.locator("#projects").scroll_into_view_if_needed()
    first_join_btn = page.locator("#projects article button:not([disabled])", has_text="Join Squad").first
    first_join_btn.click()
    page.wait_for_timeout(700)

    warroom_text_joined = page.locator("#warroom").inner_text()
    assert_cond(
        "YOUR JOINED SQUAD WAR ROOMS (2)" in warroom_text_joined.upper(),
        f"Expected 2 joined War Rooms after joining a 2nd squad. Got: {warroom_text_joined[:300]!r}",
    )
    joined_tabs = page.locator("#warroom [role='tablist'][aria-label='Joined Squad War Rooms'] [role='tab']")
    assert_cond(joined_tabs.count() == 2, f"Expected 2 joined room tabs, got {joined_tabs.count()}")
    joined_tabs.first.click()
    page.wait_for_timeout(200)
    results.append("PASS: R1 02/05 War Room joined-only filtering (1 -> 2 joined rooms) and room switching")

    # 5. 03 Smart Skill Matcher checks (R1)
    page.locator("#matcher").scroll_into_view_if_needed()
    matcher_text = page.locator("#matcher").inner_text()
    matcher_upper = matcher_text.upper()
    for required_label in ("All", "Same Area", "Same City", "Same State", "Remote", "Hackathon Sprint", "College Project", "Startup MVP", "Live Squad Gap Analyzer"):
        assert_cond(required_label.upper() in matcher_upper, f"Matcher missing '{required_label}' control/section.")

    initial_cards = page.locator("#matcher article").count()
    assert_cond(1 <= initial_cards <= 6, f"Expected <= 6 initial builder match cards, got {initial_cards}")
    show_more_btn = page.locator("#matcher button", has_text="Show More Builders")
    assert_cond(show_more_btn.count() == 1, "Missing 'Show More Builders' button in Matcher.")
    show_more_btn.click()
    page.wait_for_timeout(200)
    expanded_cards = page.locator("#matcher article").count()
    assert_cond(expanded_cards > initial_cards, f"Show More Builders did not expand cards ({initial_cards} -> {expanded_cards})")

    proximity_bar = page.locator("#matcher div:has(> span:has-text('Proximity:'))")
    proximity_bar.locator("button.kit-chip", has_text="Remote").click()
    page.wait_for_timeout(150)
    proximity_all = proximity_bar.locator("button.kit-chip", has_text="All")
    proximity_all.click()
    page.wait_for_timeout(150)
    assert_cond(
        "is-active" in (proximity_all.get_attribute("class") or ""),
        "Proximity 'All' pill did not become active on reset.",
    )
    results.append(f"PASS: R1 03 Smart Skill Matcher pills, lobbies, coverage analyzer, and Show More ({initial_cards} -> {expanded_cards} cards)")

    # 6. 04 Roadmap generation (R1) + cross-room desync regression setup
    # At this point activeProject is the newly joined 2nd squad while War Room is switched to the 1st squad.
    page.locator("#roadmap").scroll_into_view_if_needed()
    page.locator("#roadmap button", has_text="Generate Roadmap").first.click()
    page.wait_for_timeout(600)
    roadmap_text = page.locator("#roadmap").inner_text()
    assert_cond("DAY 01" in roadmap_text.upper() and "DAY 03" in roadmap_text.upper(), "04 Roadmap did not render Day 01-03 sprint plan.")
    assert_cond("Copy Markdown Plan" in roadmap_text, "04 Roadmap missing Copy Markdown Plan button.")
    results.append("PASS: R1 04 Roadmap generation & Markdown export control")

    # 7. 05 War Room channels, polls, tasks, Discuss, and 1.5s Demo Mode reply (R1, R4)
    # Regression check: generating a roadmap for another project must not break cycling sprint task status in the active War Room.
    page.locator("#warroom").scroll_into_view_if_needed()
    task_status_btn = page.locator("#warroom button[title='Click to cycle task status']").first
    before_status = task_status_btn.inner_text().strip()
    task_status_btn.click()
    page.wait_for_timeout(150)
    after_status = task_status_btn.inner_text().strip()
    assert_cond(
        before_status != after_status,
        f"Sprint task status did not cycle ({before_status} -> {after_status}); cross-room roadmap sync regression?",
    )

    page.locator("#warroom button:not([role='tab'])", has_text="Discuss").first.click()
    page.wait_for_timeout(150)
    assert_cond(
        "Discussing:" in page.locator("#warroom").inner_text(),
        "Discuss button did not quote sprint task into War Room composer.",
    )

    page.locator("#warroom button", has_text="Create Poll").click()
    page.fill("#warroom input[placeholder*='Poll question']", "Which shader palette for final demo?")
    page.fill("#warroom input[placeholder='Option 1']", "Deep Forest + Coastal")
    page.fill("#warroom input[placeholder='Option 2']", "Canopy Amber")
    page.locator("#warroom button", has_text="Post Voting Card").click()
    page.wait_for_timeout(200)
    assert_cond(
        "Which shader palette for final demo?" in page.locator("#warroom").inner_text(),
        "Quick Poll did not appear in #plan-discussion.",
    )

    page.locator("#warroom [role='tab']", has_text="#links").click()
    page.locator("#warroom [role='tab']", has_text="#general").click()
    msg_text = "Can everyone confirm our API endpoints and forest theme polish?"
    page.fill("#warroom-chat-input", msg_text)
    t_send = time.monotonic()
    page.locator("#warroom button[type='submit']", has_text="Send").click()

    page.wait_for_timeout(300)
    typing_locator = page.locator("#warroom [role='status']", has_text="typing...")
    assert_cond(typing_locator.count() >= 1, "Demo Mode did not show 'typing...' indicator after sending message.")

    page.wait_for_timeout(450)
    assert_cond(
        typing_locator.count() >= 1,
        "Typing indicator disappeared before 750ms (expected ~1.5s Demo Mode delay).",
    )

    page.wait_for_function(
        """() => {
            const wr = document.querySelector('#warroom');
            if (!wr) return false;
            const statuses = Array.from(wr.querySelectorAll('[role="status"]'));
            const stillTyping = statuses.some(el => /typing\\.\\.\\./i.test(el.textContent || ''));
            return !stillTyping;
        }""",
        timeout=3500,
    )
    elapsed_ms = (time.monotonic() - t_send) * 1000
    assert_cond(elapsed_ms >= 1200, f"Teammate reply landed too quickly ({elapsed_ms:.0f}ms < 1200ms); expected ~1500ms.")
    assert_cond(
        "Aanya Verma" in page.locator("#warroom").inner_text(),
        "War Room message feed does not show updated sender name Aanya Verma.",
    )
    results.append(f"PASS: R1/R4 War Room channels, task status ({before_status}->{after_status}), Quick Poll, Discuss, and ~1.5s Demo Mode reply (observed {elapsed_ms:.0f}ms)")

    # 8. Shareable Squad Card modal + PNG download (R1)
    page.locator("#warroom button", has_text="Share Squad Card").click()
    page.wait_for_timeout(250)
    share_card = page.locator("#share-squad-preview-card")
    assert_cond(share_card.count() == 1, "Shareable Squad Card modal did not open.")
    share_styles = share_card.evaluate(
        "el => ({ bg: getComputedStyle(el).backgroundColor, border: getComputedStyle(el).borderColor })"
    )
    assert_cond(
        share_styles["bg"] != "rgb(9, 9, 11)" and share_styles["border"] != "rgb(217, 43, 43)",
        f"Shareable Squad Card still uses brutalist colors: {share_styles}",
    )
    with page.expect_download(timeout=5000) as download_info:
        page.locator("button", has_text="Download Card (PNG)").click()
    dl = download_info.value
    assert_cond(dl.suggested_filename.endswith("-squad-card.png"), f"Unexpected PNG filename: {dl.suggested_filename}")
    results.append(f"PASS: R1 Shareable Squad Card modal & PNG export ({dl.suggested_filename})")

    assert_cond(not console_errors, f"Browser console/network errors detected: {console_errors}")
    assert_cond(not page_errors, f"Uncaught page errors detected: {page_errors}")
    font_note = " (offline sandbox blocked Google Fonts CDN)" if offline_font_requests else ""
    results.append(f"PASS: R4 Zero application/API console errors and zero uncaught page errors{font_note}")
    return results


def run_unjoined_gate_check(browser: Browser, base_url: str) -> str:
    """Verify NO JOINED SQUAD WAR ROOMS YET gate for a seeded builder with 0 joined squads."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    console_errors: list[str] = []
    page_errors: list[str] = []
    offline_font_requests: list[str] = []
    page.on(
        "requestfailed",
        lambda req: offline_font_requests.append(req.url)
        if ("fonts.googleapis.com" in (req.url or "") or "fonts.gstatic.com" in (req.url or ""))
        else console_errors.append(f"Request failed: {req.url} ({req.failure})"),
    )
    page.on(
        "console",
        lambda msg: console_errors.append(msg.text)
        if (msg.type == "error" and not ("ERR_NAME_NOT_RESOLVED" in (msg.text or "") and offline_font_requests))
        else None,
    )
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    # Switch initial demo login to seeded unjoined builder stu-priya-nair via backend endpoint rewrite
    def rewrite_demo_login(route: Any) -> None:
        if route.request.method == "POST":
            route.continue_(post_data=json.dumps({"student_id": "stu-priya-nair"}))
        else:
            route.continue_()

    page.route("**/api/auth/demo", rewrite_demo_login)
    page.goto(base_url, wait_until="networkidle", timeout=30000)
    page.wait_for_timeout(600)

    warroom_text = page.locator("#warroom").inner_text()
    assert_cond(
        "NO JOINED SQUAD WAR ROOMS YET" in warroom_text.upper(),
        f"Unjoined builder Priya Nair should see NO JOINED SQUAD WAR ROOMS YET gate. Got: {warroom_text[:300]!r}",
    )

    # Joining a squad in 02 Open Squads unlocks exactly 1 War Room
    page.locator("#projects").scroll_into_view_if_needed()
    page.locator("#projects article button:not([disabled])", has_text="Join Squad").first.click()
    page.wait_for_timeout(700)
    warroom_after = page.locator("#warroom").inner_text()
    assert_cond(
        "YOUR JOINED SQUAD WAR ROOMS (1)" in warroom_after.upper(),
        f"Joining 1 squad did not unlock War Room for unjoined builder. Got: {warroom_after[:300]!r}",
    )
    assert_cond(not console_errors, f"Console errors in unjoined gate check: {console_errors}")
    assert_cond(not page_errors, f"Page errors in unjoined gate check: {page_errors}")
    ctx.close()
    return "PASS: R1 05 War Room NO JOINED SQUAD WAR ROOMS YET gate (0 joined -> 1 joined unlock)"


def main() -> int:
    parser = argparse.ArgumentParser(description="TeamForge Black-Box E2E Acceptance Suite")
    parser.add_argument("--url", default="", help="Existing app URL; if omitted, starts vite preview.")
    parser.add_argument("--port", type=int, default=5173, help="Port for auto-started vite preview.")
    parser.add_argument("--no-backend", action="store_true", help="Do not auto-start FastAPI backend on port 8000.")
    args = parser.parse_args()

    os.environ["NO_PROXY"] = "127.0.0.1,localhost"
    os.environ["no_proxy"] = "127.0.0.1,localhost"

    backend_proc: subprocess.Popen[bytes] | None = None
    preview_proc: subprocess.Popen[bytes] | None = None
    browser_proc: subprocess.Popen[bytes] | None = None
    profile_dir = ""

    try:
        if not args.no_backend:
            backend_proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
                cwd=str(BACKEND_DIR),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            wait_for_http("http://127.0.0.1:8000/health", timeout_s=20.0)

        base_url = args.url.strip()
        if not base_url:
            base_url = f"http://127.0.0.1:{args.port}/"
            vite_bin = FRONTEND_DIR / "node_modules" / "vite" / "bin" / "vite.js"
            preview_proc = subprocess.Popen(
                ["node", str(vite_bin), "preview", "--host", "127.0.0.1", "--port", str(args.port), "--strictPort"],
                cwd=str(FRONTEND_DIR),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            wait_for_http(base_url, timeout_s=20.0)

        exe = find_browser_executable()
        browser_proc, ws_url, profile_dir = launch_cdp_browser(exe)

        with sync_playwright() as pw:
            browser = pw.chromium.connect_over_cdp(ws_url)
            context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
            page = context.new_page()
            results = run_acceptance_checks(page, base_url)
            context.close()
            gate_res = run_unjoined_gate_check(browser, base_url)
            results.insert(0, gate_res)
            browser.close()

        for line in results:
            print(line)
        print(f"\nALL {len(results)} E2E ACCEPTANCE CHECKS PASSED")
        return 0
    finally:
        if browser_proc is not None:
            browser_proc.terminate()
            try:
                browser_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                browser_proc.kill()
        if profile_dir:
            shutil.rmtree(profile_dir, ignore_errors=True)
        if preview_proc is not None:
            preview_proc.terminate()
            try:
                preview_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                preview_proc.kill()
        if backend_proc is not None:
            backend_proc.terminate()
            try:
                backend_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                backend_proc.kill()


if __name__ == "__main__":
    sys.exit(main())
