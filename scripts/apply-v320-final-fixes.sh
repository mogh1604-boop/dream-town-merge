#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

python3 - <<'PY'
from pathlib import Path
import json

changes = {}

def load(path):
    p = Path(path)
    if not p.is_file():
        raise SystemExit(f"STOP: required project file missing: {path}")
    return p.read_text(encoding="utf-8")

def once(source, old, new, label):
    n = source.count(old)
    if n != 1:
        raise SystemExit(f"STOP: {label}: expected exactly one match, found {n}")
    return source.replace(old, new, 1)

# Stage every edit in memory first; write nothing unless all expected source patterns match.
app = load("app.mjs")
expected_orders_route = "case 'orders': if (currentModal) closeModal(); renderOrders(); break;"
if app.count(expected_orders_route) < 2:
    raise SystemExit("STOP: app.mjs does not contain both final orders handlers")
changes["app.mjs"] = app

ui = load("tests/ui-smoke.test.mjs")
ui = once(ui,
"""  remove() { this.removed = true; }
""",
"""  remove() { this.removed = true; }
  setAttribute(name, value) { this.attributes ||= {}; this.attributes[name] = String(value); }
""", "fake DOM setAttribute")
ui = once(ui,
"""  'merge-target-select','merge-assistant-result',
""",
"""  'merge-target-select','merge-assistant-result','orders-list','orders-summary','page-orders',
""", "orders page test nodes")
ui = once(ui,
"""const nav = Array.from({ length: 5 }, (_, i) => new FakeElement(`.nav-item-${i}`));
""",
"""const pages = ['home', 'board', 'workshop', 'orders', 'more'].map((page) => {
  const node = page === 'orders' ? nodes.get('#page-orders') : new FakeElement(`#page-${page}`);
  node.dataset.page = page;
  return node;
});
const nav = ['home', 'board', 'workshop', 'orders', 'more'].map((action) => {
  const node = new FakeElement(`.nav-item-${action}`);
  node.dataset.action = action;
  return node;
});
""", "fake page and nav elements")
ui = once(ui,
"""  hidden: false,
  querySelector(selector) { return nodes.get(selector) || null; },
  querySelectorAll(selector) { return selector === '.nav-item' ? nav : []; },
""",
"""  hidden: false,
  documentElement: { scrollTop: 0 },
  querySelector(selector) { return nodes.get(selector) || null; },
  querySelectorAll(selector) {
    if (selector === '.nav-item') return nav;
    if (selector === '.app-page') return pages;
    return [];
  },
""", "fake document page queries")
ui = once(ui,
"""globalThis.window = {
  addEventListener() {},
""",
"""globalThis.window = {
  scrollY: 0,
  scrollTo() {},
  addEventListener() {},
""", "fake window scrolling")

ui = once(ui,
"""    clickAction(action);
    assert.ok(nodes.get('#overlay-root').innerHTML.includes(expected), `screen ${action} should render`);
""",
"""    clickAction(action);
    if (action === 'orders') {
      assert.equal(nodes.get('#page-orders').hidden, false, 'orders page should become visible');
      assert.match(nodes.get('#orders-list').innerHTML, /order-card|empty-state/);
    } else {
      assert.ok(nodes.get('#overlay-root').innerHTML.includes(expected), `screen ${action} should render`);
    }
""", "principal screens orders assertion")
ui = once(ui,
"""  clickAction('orders');
  assert.match(nodes.get('#overlay-root').innerHTML, /روش ساخت/);
""",
"""  clickAction('orders');
  assert.equal(nodes.get('#page-orders').hidden, false);
  assert.match(nodes.get('#orders-list').innerHTML, /روش ساخت/);
""", "orders recipe assertion")
ui = once(ui,
"""  assert.match(nodes.get('#overlay-root').innerHTML, /assets\\/npcs\\//);
""",
"""  assert.match(nodes.get('#orders-list').innerHTML, /assets\\/npcs\\//);
""", "orders customer artwork assertion")
ui = once(ui,
"""  assert.match(app, /const APP_VERSION = '3\\.1\\.0'/);
""",
"""  assert.match(app, /const APP_VERSION = '3\\.2\\.0'/);
""", "app version assertion")
ui = once(ui,
"""test('offline cache is versioned for 3.1.0 merge assistant and updated board assets', () => {
""",
"""test('offline cache is versioned for 3.2.0 redesign and updated board assets', () => {
""", "offline cache test title")
ui = once(ui,
"""  assert.match(sw, /ghazamaza-full-v310/);
""",
"""  assert.match(sw, /ghazamaza-full-v320/);
""", "offline cache key assertion")
ui = once(ui,
"""  assert.match(gradle, /versionCode 23/);
  assert.match(gradle, /versionName '3\\.1\\.0'/);
""",
"""  assert.match(gradle, /versionCode 24/);
  assert.match(gradle, /versionName '3\\.2\\.0'/);
""", "Android version assertions")
changes["tests/ui-smoke.test.mjs"] = ui

gradle = load("android/app/build.gradle")
gradle = once(gradle, "versionCode 23; versionName '3.1.0'",
              "versionCode 24; versionName '3.2.0'", "Android version")
changes["android/app/build.gradle"] = gradle

package_data = json.loads(load("package.json"))
if package_data.get("version") != "3.1.0":
    raise SystemExit(f"STOP: package.json version expected 3.1.0, found {package_data.get('version')}")
package_data["version"] = "3.2.0"
changes["package.json"] = json.dumps(package_data, ensure_ascii=False, indent=2) + "\n"

lock_data = json.loads(load("package-lock.json"))
if lock_data.get("version") != "2.3.2":
    raise SystemExit(f"STOP: package-lock.json top version expected 2.3.2, found {lock_data.get('version')}")
lock_data["version"] = "3.2.0"
root_package = lock_data.get("packages", {}).get("")
if isinstance(root_package, dict):
    root_package["version"] = "3.2.0"
changes["package-lock.json"] = json.dumps(lock_data, ensure_ascii=False, indent=2) + "\n"

# Apply only after all guards have passed.
for path, content in changes.items():
    Path(path).write_text(content, encoding="utf-8")
    print("UPDATED:", path)
print("Ghazamaza 3.2.0 compatibility patch applied.")
PY
