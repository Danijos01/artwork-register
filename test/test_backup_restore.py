"""Run with pytest and playwright installed, and a Playwright Chromium browser.

Put this file in the project's test/ directory. From the project root run:
    python -m playwright install chromium
    python -m pytest test/test_backup_restore.py
"""
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def test_restore_artwork_in_fresh_browser(tmp_path):
    app = Path("dist/Artwork_Register.html").resolve(strict=True).as_uri()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        source = browser.new_context()
        page = source.new_page()
        page.goto(app)
        fields = {
            "title": "Forma número dos",
            "artist": "Example Artist",
            "medium": "Ink on paper",
            "notes": "Private studio note",
        }
        for field, value in fields.items():
            page.locator(f'[name="{field}"]').fill(value)
        page.get_by_role("button", name="Save artwork").click()
        expect(page.locator("#count")).to_have_text("1")
        with page.expect_download() as download:
            page.get_by_role("button", name="Download JSON backup").click()
        backup = tmp_path / "backup.json"
        download.value.save_as(backup)
        records = json.loads(backup.read_text(encoding="utf-8"))["records"]
        assert len(records) == 1
        assert all(records[0][key] == value for key, value in fields.items())
        source.close()

        fresh = browser.new_context()
        restored = fresh.new_page()
        restored.goto(app)
        expect(restored.locator("#count")).to_have_text("0")
        restored.locator("#import").set_input_files(backup)
        expect(restored.locator("#count")).to_have_text("1")
        restored.get_by_role("button", name="Edit Forma número dos").click()
        for field, value in fields.items():
            expect(restored.locator(f'[name="{field}"]')).to_have_value(value)
        restored.locator("#import").set_input_files(backup)
        expect(restored.locator("#notice")).to_contain_text("1 identical record(s) skipped")
        expect(restored.locator("#count")).to_have_text("1")
        browser.close()
