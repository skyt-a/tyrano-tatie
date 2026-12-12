'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { launchArgs, legacyFirstScenario, preparePreview } = require('../src/previewProject');

const original = '; start\n[jump storage="title_screen.ks"]\n';
const scenario = (dir, file) => path.join(dir, 'data', 'scenario', file);
const config = (dir) => path.join(dir, 'data', 'system', 'Config.tjs');
const read = (file) => fs.readFile(file, 'utf8');

async function fixture(t) {
    const base = await fs.mkdtemp(path.join(os.tmpdir(), 'tatie-test-'));
    t.after(() => fs.rm(base, { recursive: true, force: true }));
    const root = path.join(base, 'テスト 作品');
    await fs.mkdir(scenario(root, 'system'), { recursive: true });
    await fs.mkdir(path.dirname(config(root)), { recursive: true });
    await fs.writeFile(scenario(root, 'first.ks'), original);
    await fs.writeFile(config(root), ';projectID = test;\r\n;configSave = file\r\n;scWidth = 640;\r\n');
    await fs.writeFile(scenario(root, 'start.ks'), 'on disk');
    return { root, storage: 'start.ks', text: 'skip\r\n[tb_start_text mode=1 ]\r\n未保存の行\r\n次の行', lineIndex: 2 };
}

async function open(t, input) {
    const preview = await preparePreview(input);
    t.after(preview.dispose);
    return preview;
}

test('runs from the unsaved cursor line without touching the project or its saves', async (t) => {
    const input = await fixture(t);
    const { root } = input;
    const oldConfig = await read(config(root));
    for (const file of ['_vscode_preview.ks', 'system/_vscode_preview.ks']) {
        await fs.writeFile(scenario(root, file), 'author data');
    }
    const { cwd, profile, dispose } = await open(t, input);
    const first = await read(scenario(cwd, 'first.ks'));
    const entry = first.match(/storage="([^"]+)"/)[1];
    const text = await read(scenario(cwd, entry));
    assert.match(first, /^; start\n\[jump/);
    assert.match(text, /; Source: start\.ks:3/);
    assert.match(text, /\[tb_start_text mode=1 \]\n未保存の行\n次の行\n$/);
    assert.doesNotMatch(text, /skip|on disk/);
    assert.match(await read(scenario(cwd, 'system/' + entry)), /_system_preview_ks='start\.ks'/);
    assert.match(await read(config(cwd)), /;scWidth = 640;/);
    assert.match(await read(config(cwd)), /;projectID = tatiepreview\w+;\n;configSave = webstorage;/);
    assert.equal(await read(config(root)), oldConfig);
    assert.equal(await read(scenario(root, 'first.ks')), original);
    assert.equal(await read(scenario(root, 'start.ks')), 'on disk');
    await assert.rejects(fs.stat(scenario(root, entry)), { code: 'ENOENT' });

    // Regression: an edit made while preview was open used to be lost on close.
    const edited = original + '; edits made during the preview\n';
    await fs.writeFile(scenario(root, 'first.ks'), edited);
    await fs.writeFile(scenario(cwd, 'start.ks'), 'runtime write');
    await dispose();
    assert.equal(await read(scenario(root, 'first.ks')), edited);
    assert.equal(await read(scenario(root, 'start.ks')), 'on disk');
    assert.equal(await read(scenario(root, '_vscode_preview.ks')), 'author data');
    assert.equal(await read(scenario(root, 'system/_vscode_preview.ks')), 'author data');
    for (const file of [cwd, profile, path.join(root, 'tmp')]) {
        await assert.rejects(fs.stat(file), { code: 'ENOENT' });
    }
});

test('isolates overlapping previews and excludes the old backup from both copies', async (t) => {
    const input = await fixture(t);
    const backup = path.join('tmp', 'tatie-preview', 'first.ks.bak');
    const generated = '; @tatie-preview generated first.ks\n; start\n[jump storage="_vscode_preview.ks"]\n';
    assert.equal(legacyFirstScenario(original), generated);
    await fs.mkdir(path.dirname(path.join(input.root, backup)), { recursive: true });
    await fs.writeFile(path.join(input.root, backup), original);
    await fs.writeFile(scenario(input.root, 'first.ks'), generated + '; edited\n');
    const a = await open(t, input);
    const b = await open(t, input);
    assert.notEqual(a.cwd, b.cwd);
    assert.notEqual(a.profile, b.profile);
    assert.notEqual(await read(config(a.cwd)), await read(config(b.cwd)));
    await assert.rejects(fs.stat(path.join(a.cwd, backup)), { code: 'ENOENT' });
    await a.dispose();
    assert.doesNotMatch(await read(scenario(b.cwd, 'first.ks')), /_vscode_preview/);
    await b.dispose();
    assert.equal(await read(path.join(input.root, backup)), original);
    assert.equal(await read(scenario(input.root, 'first.ks')), generated + '; edited\n');
});

test('supports a first.ks without the standard title jump and text after a block', async (t) => {
    const input = await fixture(t);
    await fs.writeFile(scenario(input.root, 'first.ks'), '; init');
    const { cwd } = await open(t, { ...input, text: '[tb_start_text]\n[_tb_end_text]\nafter' });
    const first = await read(scenario(cwd, 'first.ks'));
    assert.match(first, /^; init\n\n\[jump/);
    const text = await read(scenario(cwd, first.match(/storage="([^"]+)"/)[1]));
    assert.doesNotMatch(text, /tb_start_text/);
    assert.match(text, /\nafter\n$/);
});

test('an aborted copy or missing entry cannot change the original', async (t) => {
    const input = await fixture(t);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(preparePreview({ ...input, signal: controller.signal }), { name: 'AbortError' });
    assert.equal(await read(scenario(input.root, 'first.ks')), original);
    await fs.unlink(scenario(input.root, 'first.ks'));
    await assert.rejects(preparePreview(input), { code: 'ENOENT' });
    assert.deepEqual(await fs.readdir(scenario(input.root, '')).then((files) => files.sort()), ['start.ks', 'system']);
});

test('internal links point into the copy and external links fail closed', { skip: process.platform === 'win32' }, async (t) => {
    const input = await fixture(t);
    const first = scenario(input.root, 'first.ks');
    await fs.rename(first, scenario(input.root, 'init.ks'));
    await fs.symlink('init.ks', first);
    const p = await open(t, input);
    assert.equal(await read(first), original);
    assert.notEqual(await read(scenario(p.cwd, 'first.ks')), original);
    await fs.symlink(path.dirname(input.root), path.join(input.root, 'outside'));
    await assert.rejects(preparePreview(input), /outside the project/);
    assert.equal(await read(first), original);
});

test('NW.js gets a fresh profile after the app path, without altering custom launchers', () => {
    const profile = '/path with spaces/profile';
    const flag = '--user-data-dir=' + profile;
    assert.deepEqual(launchArgs('npx', ['nw', '.'], profile), ['nw', '.', flag]);
    assert.deepEqual(launchArgs('nw.exe', ['.', '--user-data-dir=old'], profile), ['.', flag]);
    assert.deepEqual(launchArgs('npx.cmd', ['--yes', 'nw@latest', '.', '--user-data-dir', 'old'], profile), ['--yes', 'nw@latest', '.', flag]);
    assert.deepEqual(launchArgs('custom', ['--app', '.'], profile), ['--app', '.']);
});
