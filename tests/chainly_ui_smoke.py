"""Local browser smoke checks for Chainly UI (no production accounts or APIs).

Run: python -m pip install playwright && python -m playwright install chromium
     python tests/chainly_ui_smoke.py
Optional: CHROMIUM_PATH=/path/to/chromium
"""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://chainly.test"


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "chainly.test":
        route.abort()
        return
    path = (ROOT / url.path.lstrip("/")).resolve()
    if path.is_dir():
        path /= "index.html"
    if not path.is_relative_to(ROOT) or not path.is_file():
        route.fulfill(status=404, body="Not found")
        return
    route.fulfill(
        status=200,
        content_type=mimetypes.guess_type(path)[0] or "application/octet-stream",
        body=path.read_bytes(),
    )


def fit(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Horizontal overflow"


def smoke(browser, width):
    context = browser.new_context(
        viewport={"width": width, "height": 900},
        service_workers="block", reduced_motion="reduce", color_scheme="light"
    )
    context.route("**/*", serve)
    # Exercise the existing login gate after the initial automatic SSO redirect.
    context.add_init_script("sessionStorage.setItem('chainlysuperapp.ssoTried','1')")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ORIGIN + "/chainly-superapp/")
    expect(page.locator("#guestBtn")).to_be_visible()
    assert page.locator("#cx-theme-toggle").count() == 0
    expect(page.locator("#ssoLoginBtn")).to_be_visible()
    expect(page.locator("#ssoRegisterBtn")).to_be_visible()
    page.locator("#guestBtn").click()
    expect(page.locator("#view-home")).to_be_visible()
    expect(page.locator("#saldo")).to_be_visible()
    expect(page.locator("#search")).to_be_visible()
    fit(page)
    before = page.locator("#saldo").inner_text()
    page.locator("#eye").click()
    assert page.locator("#saldo").inner_text() != before
    page.locator("#eye").click()
    assert page.locator("#saldo").inner_text() == before
    for destination in ("transaksi", "qris", "poin", "akun", "home"):
        btn = page.locator(f'nav.tabs [data-go="{destination}"]')
        btn.click()
        expect(btn).to_have_attribute("aria-current", "page")
        expect(page.locator("#view-" + destination)).to_be_visible()
        fit(page)
    page.locator("#superTheme").click()
    expect(page.locator("#superTheme")).to_have_attribute("aria-pressed", "true")
    assert page.locator("body").evaluate("(el) => el.classList.contains('dark')")
    page.reload()
    expect(page.locator("#superTheme")).to_have_attribute("aria-pressed", "true")
    fit(page)
    page.locator("#superTheme").click()
    expect(page.locator("#superTheme")).to_have_attribute("aria-pressed", "false")

    page.goto(ORIGIN + "/chainlyid/")
    expect(page.locator("#authForm")).to_be_visible()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    assert page.locator("#cx-theme-toggle").count() == 0
    expect(page.locator("#authSubmit")).to_be_visible()
    expect(page.locator(".captcha-box").first).to_be_visible()
    fit(page)
    page.locator("#themeToggle").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    fit(page)
    page.locator("#accountCard .tabs button").filter(has_text="Daftar").click()
    expect(page.locator("#regName")).to_be_visible()
    expect(page.locator("#authSubmit")).to_be_visible()
    fit(page)

    # Verify redirect arguments through the existing alias, and the authorize form.
    query = "?authorize=chainly-superapp&redirect=%2Fchainly-superapp%2F&scope=openid%20profile%20email"
    page.goto(ORIGIN + "/chainlysso/" + query + "#test")
    page.wait_for_url("**/chainlyid/**")
    parsed = urlsplit(page.url)
    assert parse_qs(parsed.query) == parse_qs(query[1:])
    assert parsed.fragment == "test"
    expect(page.locator("#cidAuthOverlay")).to_be_visible()
    expect(page.locator("#cidAuthSubmit")).to_be_visible()
    expect(page.locator("#cidAuthCard .captcha-box")).to_be_visible()
    fit(page)
    page.locator("#cidAuthCard .tabs button").filter(has_text="Daftar").click()
    expect(page.locator("#cidAuthSubmit")).to_be_visible()
    fit(page)
    page.goto(ORIGIN + "/chainly-superapp/")
    expect(page.locator("#superTheme")).to_have_attribute("aria-pressed", "true")
    assert not errors, errors
    print(f"PASS {width}px: guest, wallet privacy, tabs, theme, portal + authorize login/register, SSO alias")
    context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None)
        try:
            for width in (320, 390, 768, 1440):
                smoke(browser, width)
        finally:
            browser.close()
