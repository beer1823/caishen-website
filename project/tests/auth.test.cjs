const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const { TextEncoder } = require("node:util");

const root = path.resolve(__dirname, "..");
const authSource = fs.readFileSync(path.join(root, "auth.js"), "utf8");

function makeStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); },
        snapshot() { return Object.fromEntries(values); }
    };
}

function loadAuthPage(page, inputs = {}, initialUsers = []) {
    const handlers = {};
    const alerts = [];
    const fields = Object.fromEntries(
        Object.entries(inputs).map(([id, value]) => [id, { value, checked: Boolean(value) }])
    );
    const form = {
        addEventListener(event, handler) {
            if (event === "submit") handlers[page] = handler;
        }
    };
    const document = {
        getElementById(id) {
            if (id === `${page}Form`) return form;
            return fields[id] || null;
        }
    };
    const localStorage = makeStorage({ users: JSON.stringify(initialUsers) });
    const sessionStorage = makeStorage();
    const window = { location: { href: "" } };
    const sandbox = {
        document,
        localStorage,
        sessionStorage,
        window,
        crypto: webcrypto,
        TextEncoder,
        alert: message => alerts.push(message),
        console
    };

    vm.runInNewContext(authSource, sandbox, { filename: "auth.js" });
    return { handlers, alerts, fields, localStorage, sessionStorage, window };
}

async function sha256Hex(value) {
    const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

test("registration page uses the shared authentication handler", () => {
    const html = fs.readFileSync(path.join(root, "register.html"), "utf8");
    assert.match(html, /<script\s+src=["']auth\.js["']\s*><\/script>/i);
    assert.doesNotMatch(html, /localStorage\.setItem\(["']userPassword["']/);
});

test("registration requires terms acceptance before saving a user", async () => {
    const app = loadAuthPage("register", {
        registerName: "Test User",
        registerEmail: "test@example.com",
        registerPassword: "sample-pass-123",
        confirmPassword: "sample-pass-123",
        agreeTerms: false
    });

    await app.handlers.register({ preventDefault() {} });

    assert.deepEqual(JSON.parse(app.localStorage.getItem("users")), []);
    assert.match(app.alerts.at(-1), /điều khoản/i);
});

test("registration stores a hash and login accepts that same password", async () => {
    const app = loadAuthPage("register", {
        registerName: "Test User",
        registerEmail: "test@example.com",
        registerPassword: "sample-pass-123",
        confirmPassword: "sample-pass-123",
        agreeTerms: true
    });

    await app.handlers.register({ preventDefault() {} });

    const users = JSON.parse(app.localStorage.getItem("users"));
    assert.equal(users.length, 1);
    assert.equal(users[0].passwordHash, await sha256Hex("sample-pass-123"));
    assert.equal(Object.hasOwn(users[0], "password"), false);

    const login = loadAuthPage("login", {
        loginEmail: "TEST@example.com",
        loginPassword: "sample-pass-123"
    }, users);
    await login.handlers.login({ preventDefault() {} });

    assert.equal(JSON.parse(login.sessionStorage.getItem("currentUser")).name, "Test User");
    assert.equal(login.window.location.href, "thitruong.html");
});

test("account dashboard reads the session created by login", () => {
    const html = fs.readFileSync(path.join(root, "dashboard.html"), "utf8");
    assert.match(html, /sessionStorage\.getItem\(["']currentUser["']\)/);
    assert.match(html, /currentUser\.name/);
    assert.doesNotMatch(html, /localStorage\.getItem\(["']currentUser["']\)/);
});

test("asset action buttons are properly balanced", () => {
    const html = fs.readFileSync(path.join(root, "taisan.html"), "utf8");
    const actions = html.match(/<section class="actions">([\s\S]*?)<\/section>/i)?.[1];
    assert.ok(actions, "asset actions section should exist");
    assert.equal((actions.match(/<button\b/gi) || []).length, (actions.match(/<\/button>/gi) || []).length);
});
