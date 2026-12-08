import assert from "node:assert/strict";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {build} from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temp = await mkdtemp(path.join(tmpdir(), "annotate-save-modes-"));
try {
    const outfile = path.join(temp, "imagePackage.mjs");
    await build({
        entryPoints: [path.join(root, "src/editor/imagePackage.ts")],
        outfile,
        bundle: true,
        format: "esm",
        platform: "node",
        target: "node20",
    });
    const {
        PACKAGE_KEY, PACKAGE_VERSION, PACKAGE_VERSION_V1,
        hasPackage, readPackage, writePackage,
    } = await import(pathToFileURL(outfile).href);

    const png = new Uint8Array(Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
    ));
    const webp = new Uint8Array(Buffer.from(
        "UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJQBOgCHwAP7++9AAAAA=",
        "base64",
    ));
    const scene = {
        version: 4,
        blockId: "block-save-mode",
        assetPath: "",
        imageWidth: 1200,
        imageHeight: 800,
        canvas: {
            width: 1200, height: 800, naturalWidth: 1200, naturalHeight: 800,
            matrix: {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}, background: null,
        },
        viewport: {zoom: 1, panX: 0, panY: 0},
        objects: [],
        updatedAt: 1,
    };
    const base = {
        dataUrl: `data:image/jpeg;base64,${Buffer.from("真实图片字节".repeat(800)).toString("base64")}`,
        width: 1200,
        height: 800,
    };
    const v1Data = {version: PACKAGE_VERSION_V1, base, scene};
    const v1 = writePackage(png, v1Data);
    assert.ok(Buffer.from(v1).includes(Buffer.from("tEXt")));
    assert.deepEqual(readPackage(v1), v1Data);
    console.log("PASS  v1 PNG/tEXt 旧格式可读取");

    const v2Data = {version: PACKAGE_VERSION, base, scene};
    const v2Png = writePackage(png, v2Data);
    assert.ok(Buffer.from(v2Png).includes(Buffer.from("zTXt")));
    assert.deepEqual(readPackage(v2Png), v2Data);
    assert.ok(v2Png.length < v1.length);
    console.log(`PASS  v2 PNG/zTXt 写读一致，${v1.length} → ${v2Png.length} 字节`);

    const migrated = writePackage(png, {...readPackage(v1), version: PACKAGE_VERSION});
    assert.deepEqual(readPackage(migrated), v2Data);
    console.log("PASS  v1 工程可按当前模式迁移为 v2，base 与 scene 不变");

    const v2Webp = writePackage(webp, v2Data);
    assert.equal(Buffer.from(v2Webp.subarray(0, 4)).toString(), "RIFF");
    assert.equal(Buffer.from(v2Webp.subarray(8, 12)).toString(), "WEBP");
    assert.ok(Buffer.from(v2Webp).includes(Buffer.from("zTXt")));
    assert.deepEqual(readPackage(v2Webp), v2Data);
    console.log("PASS  WebP RIFF/zTXt 写读一致，RIFF 长度与奇数字节填充有效");

    let repeated = v2Webp;
    const sizes = [repeated.length];
    for (let i = 0; i < 12; i++) {
        repeated = writePackage(repeated, v2Data);
        assert.deepEqual(readPackage(repeated), v2Data);
        sizes.push(repeated.length);
    }
    assert.ok(sizes.every((size) => size === sizes[0]));
    const packageChunks = Buffer.from(repeated).toString("latin1").split(PACKAGE_KEY).length - 1;
    assert.equal(packageChunks, 1);
    console.log(`PASS  同一底图与场景连续封装 12 次，体积固定 ${sizes[0]} 字节且仅一个工程块`);

    const damaged = new Uint8Array(v2Png);
    damaged[Buffer.from(damaged).indexOf(Buffer.from(PACKAGE_KEY)) + PACKAGE_KEY.length + 8] ^= 0x40;
    assert.equal(hasPackage(damaged), true);
    assert.equal(readPackage(damaged), null);
    console.log("PASS  损坏工程仍被识别并拒绝解析，保存保护入口保持有效");

    assert.throws(() => writePackage(png, {...v2Data, version: 999}), /版本不兼容/);
    console.log("PASS  未知版本不能写入");
    console.log("OK  保存格式回归全部通过");
} finally {
    await rm(temp, {recursive: true, force: true});
}
