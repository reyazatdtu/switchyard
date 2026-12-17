"""Optional real-browser checks. pip install playwright ; set CHROMIUM if needed."""
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("TEST_URL", "http://127.0.0.1:4173")
OUT = Path(os.environ.get("SCREENSHOTS", str(Path(tempfile.gettempdir()) / "switchyard-shots")))
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"])
    owner = browser.new_context(viewport={"width": 1440, "height": 980})
    page = owner.new_page()
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    expect(page.get_by_role("heading", name="Studio Launch")).to_be_visible()
    page.screenshot(path=str(OUT / "Switchyard-desktop.png"), full_page=True, animations="disabled")

    page.get_by_role("button", name="New card", exact=True).click()
    page.get_by_label("Title", exact=True).fill("Review the launch checklist")
    page.get_by_label("Description", exact=True).fill("A deterministic browser test for drag-and-drop.")
    page.get_by_label("Priority", exact=True).select_option("High")
    page.get_by_label("List", exact=True).select_option(label="To do")
    page.get_by_role("button", name="Create card", exact=True).click()
    src = page.locator('article.card').filter(has_text="Review the launch checklist")
    dest = page.get_by_role("list", name="In progress cards").locator("article").first
    expect(src).to_be_visible()
    src.drag_to(dest, target_position={"x": 14, "y": 8})
    expect(page.get_by_role("list", name="In progress cards").get_by_role("button", name="Review the launch checklist")).to_be_visible()
    page.reload()
    expect(page.get_by_role("list", name="In progress cards").get_by_role("button", name="Review the launch checklist")).to_be_visible()
    page.get_by_role("button", name="Review the launch checklist").focus()
    page.keyboard.press("Enter")
    page.get_by_label("List", exact=True).select_option(label="Done")
    page.get_by_role("button", name="Save card").click()
    expect(page.get_by_role("list", name="Done cards").get_by_role("button", name="Review the launch checklist")).to_be_visible()

    page.get_by_role("searchbox", name="Search cards").fill("launch checklist")
    expect(page.locator("article.card")).to_have_count(1)
    page.get_by_label("Filter by priority").select_option("Low")
    expect(page.locator("article.card")).to_have_count(0)
    page.get_by_label("Filter by priority").select_option("")
    page.get_by_role("button", name="List", exact=True).click()
    expect(page.get_by_role("table", name="Cards").get_by_text("Review the launch checklist")).to_be_visible()
    page.get_by_role("button", name="Activity", exact=True).click()
    expect(page.get_by_role("heading", name="Workspace activity")).to_be_visible()
    expect(page.get_by_text("Moved “Review the launch checklist” to In progress.")).to_be_visible()

    page.get_by_role("button", name="Invite", exact=True).click()
    page.get_by_label("Access", exact=True).select_option("viewer")
    page.get_by_role("button", name="Create invitation").click()
    link = page.get_by_label("Copy this link").input_value()
    viewer = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    phone = viewer.new_page()
    phone.on("pageerror", lambda e: errors.append(str(e)))
    phone.goto(link)
    expect(phone.get_by_role("heading", name="Studio Launch")).to_be_visible()
    expect(phone.get_by_role("status").last).to_contain_text("You joined the workspace.")
    expect(phone.get_by_role("button", name="New card", exact=True)).to_have_count(0)
    assert phone.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    phone.get_by_role("button", name="Toggle navigation").click()
    expect(phone.get_by_text("Viewer access")).to_be_visible()
    phone.get_by_role("button", name="Toggle navigation").click()
    phone.screenshot(path=str(OUT / "Switchyard-mobile.png"), full_page=True, animations="disabled")
    assert not errors, errors
    print("PASS: desktop CRUD, mouse drag and reload, keyboard entry and move, filters, list/activity views, invitation handoff, and viewer on phone.")
    browser.close()
