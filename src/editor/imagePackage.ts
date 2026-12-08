/**
 * 一张图片同时保存成品画面和可编辑工程数据。
 *
 * 标准模式沿用 v1：PNG 成品 + 未压缩 tEXt，原图字节不变。
 * 轻量模式使用 v2：WebP 成品 + deflate 压缩的 zTXt 数据。
 * WebP 没有 PNG 物理块，因此把同一份 zTXt 数据放进 WebP 可忽略的自定义 RIFF 块。
 */

import {deflate, inflate} from "pako";
import type {AnnotScene} from "../types";
import {tr} from "../i18n";

/** 工程块的关键字；普通图片没有这个块，就按未编辑过的图片处理 */
export const PACKAGE_KEY = "siyuan-plugin-annotate";
export const PACKAGE_VERSION_V1 = 1;
export const PACKAGE_VERSION = 2;

/** 完整底图；轻量模式首次封装后可能已是不可逆转换的 WebP */
export interface ImageBase {
    /** data:image/...;base64,... */
    dataUrl: string;
    width: number;
    height: number;
}

export interface ImagePackage {
    version: number;
    base: ImageBase;
    scene: AnnotScene;
}

const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function isPng(bytes: Uint8Array): boolean {
    if (bytes.length < 8) return false;
    return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}

function isWebp(bytes: Uint8Array): boolean {
    return bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF"
        && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP";
}

function readUint32(bytes: Uint8Array, offset: number): number {
    return (((bytes[offset] << 24) | (bytes[offset + 1] << 16)
        | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0);
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
    return (((bytes[offset]) | (bytes[offset + 1] << 8)
        | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0);
}

function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
    bytes[offset] = (value >>> 24) & 0xff;
    bytes[offset + 1] = (value >>> 16) & 0xff;
    bytes[offset + 2] = (value >>> 8) & 0xff;
    bytes[offset + 3] = value & 0xff;
}

function writeUint32LE(bytes: Uint8Array, offset: number, value: number): void {
    bytes[offset] = value & 0xff;
    bytes[offset + 1] = (value >>> 8) & 0xff;
    bytes[offset + 2] = (value >>> 16) & 0xff;
    bytes[offset + 3] = (value >>> 24) & 0xff;
}

function fourCc(value: string): Uint8Array {
    return new TextEncoder().encode(value);
}

function chunkType(bytes: Uint8Array, offset: number): string {
    return String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
}

function concat(parts: Uint8Array[]): Uint8Array {
    const size = parts.reduce((sum, part) => sum + part.length, 0);
    const out = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}

interface ContainerChunk {
    start: number;
    size: number;
    type: string;
    dataStart: number;
    dataEnd: number;
}

function pngChunksOf(bytes: Uint8Array): ContainerChunk[] {
    const chunks: ContainerChunk[] = [];
    let offset = 8;
    while (offset + 12 <= bytes.length) {
        const length = readUint32(bytes, offset);
        if (length > bytes.length - offset - 12) break;
        chunks.push({
            start: offset, size: 12 + length, type: chunkType(bytes, offset),
            dataStart: offset + 8, dataEnd: offset + 8 + length,
        });
        offset += 12 + length;
    }
    return chunks;
}

function webpChunksOf(bytes: Uint8Array): ContainerChunk[] {
    const chunks: ContainerChunk[] = [];
    let offset = 12;
    while (offset + 8 <= bytes.length) {
        const length = readUint32LE(bytes, offset + 4);
        const size = 8 + length + (length & 1);
        if (length > bytes.length - offset - 8) break;
        chunks.push({
            start: offset, size, type: String.fromCharCode(...bytes.subarray(offset, offset + 4)),
            dataStart: offset + 8, dataEnd: offset + 8 + length,
        });
        offset += size;
    }
    return chunks;
}

function isOurChunk(bytes: Uint8Array, chunk: ContainerChunk): boolean {
    if (chunk.type !== "tEXt" && chunk.type !== "zTXt") return false;
    const separator = PACKAGE_KEY.length;
    if (chunk.dataStart + separator >= chunk.dataEnd) return false;
    if (bytes[chunk.dataStart + separator] !== 0) return false;
    return new TextDecoder().decode(bytes.subarray(chunk.dataStart, chunk.dataStart + separator)) === PACKAGE_KEY;
}

/** 是否带有本插件的工程块；损坏或不兼容时也用于阻止覆盖保存。 */
export function hasPackage(bytes: Uint8Array): boolean {
    if (isPng(bytes)) return pngChunksOf(bytes).some((chunk) => isOurChunk(bytes, chunk));
    if (isWebp(bytes)) return webpChunksOf(bytes).some((chunk) => isOurChunk(bytes, chunk));
    return false;
}

function validPackage(value: unknown, version: number): ImagePackage | null {
    const data = value as ImagePackage | null;
    if (!data || data.version !== version) return null;
    if (!data.base?.dataUrl?.startsWith("data:image/")) return null;
    if (!data.scene || !Array.isArray(data.scene.objects)) return null;
    return data;
}

function readChunkPackage(bytes: Uint8Array, chunk: ContainerChunk, crcEnd?: number): ImagePackage | null {
    if (!isOurChunk(bytes, chunk)) return null;
    if (crcEnd !== undefined && crc32(bytes.subarray(chunk.start + 4, crcEnd)) !== readUint32(bytes, crcEnd)) return null;
    try {
        let payload = bytes.subarray(chunk.dataStart + PACKAGE_KEY.length + 1, chunk.dataEnd);
        let version = PACKAGE_VERSION_V1;
        if (chunk.type === "zTXt") {
            if (payload.length < 1 || payload[0] !== 0) return null;
            payload = inflate(payload.subarray(1));
            version = PACKAGE_VERSION;
        }
        return validPackage(JSON.parse(new TextDecoder().decode(payload)), version);
    } catch {
        return null;
    }
}

/** 同时读取 v1 PNG/tEXt 与 v2 PNG、WebP 的 zTXt 工程数据。 */
export function readPackage(bytes: Uint8Array): ImagePackage | null {
    if (isPng(bytes)) {
        for (const chunk of pngChunksOf(bytes)) {
            if (!isOurChunk(bytes, chunk)) continue;
            return readChunkPackage(bytes, chunk, chunk.dataEnd);
        }
        return null;
    }
    if (isWebp(bytes)) {
        for (const chunk of webpChunksOf(bytes)) {
            if (!isOurChunk(bytes, chunk)) continue;
            return readChunkPackage(bytes, chunk);
        }
    }
    return null;
}

function packagePayload(data: ImagePackage): {type: string; payload: Uint8Array} {
    const keyword = new TextEncoder().encode(PACKAGE_KEY);
    const json = new TextEncoder().encode(JSON.stringify(data));
    if (data.version === PACKAGE_VERSION_V1) {
        return {type: "tEXt", payload: concat([keyword, new Uint8Array([0]), json])};
    }
    if (data.version === PACKAGE_VERSION) {
        return {type: "zTXt", payload: concat([keyword, new Uint8Array([0, 0]), deflate(json)])};
    }
    throw new Error(tr("err.packageVersion", "图片工程数据版本不兼容，已阻止保存"));
}

function pngChunk(type: string, payload: Uint8Array): Uint8Array {
    const head = new Uint8Array(8);
    writeUint32(head, 0, payload.length);
    head.set(fourCc(type), 4);
    const tail = new Uint8Array(4);
    writeUint32(tail, 0, crc32(concat([fourCc(type), payload])));
    return concat([head, payload, tail]);
}

function writePngPackage(png: Uint8Array, data: ImagePackage): Uint8Array {
    const kept = pngChunksOf(png)
        .filter((chunk) => !isOurChunk(png, chunk))
        .map((chunk) => png.subarray(chunk.start, chunk.start + chunk.size));
    const {type, payload} = packagePayload(data);
    const chunk = pngChunk(type, payload);
    const iendIndex = kept.findIndex((part) => chunkType(part, 0) === "IEND");
    if (iendIndex < 0) throw new Error(tr("err.notPng", "不是有效的 PNG，无法写入编辑数据"));
    return concat([PNG_SIGNATURE, ...kept.slice(0, iendIndex), chunk, ...kept.slice(iendIndex)]);
}

function webpChunk(type: string, payload: Uint8Array): Uint8Array {
    const head = new Uint8Array(8);
    head.set(fourCc(type), 0);
    writeUint32LE(head, 4, payload.length);
    const padding = payload.length & 1 ? [new Uint8Array([0])] : [];
    return concat([head, payload, ...padding]);
}

function writeWebpPackage(webp: Uint8Array, data: ImagePackage): Uint8Array {
    const kept = webpChunksOf(webp)
        .filter((chunk) => !isOurChunk(webp, chunk))
        .map((chunk) => webp.subarray(chunk.start, chunk.start + chunk.size));
    const {type, payload} = packagePayload(data);
    const result = concat([webp.subarray(0, 12), ...kept, webpChunk(type, payload)]);
    writeUint32LE(result, 4, result.length - 8);
    return result;
}

/** 写入前移除旧工程块，同一底图反复保存不会累积历史副本。 */
export function writePackage(image: Uint8Array, data: ImagePackage): Uint8Array {
    if (isPng(image)) return writePngPackage(image, data);
    if (isWebp(image)) return writeWebpPackage(image, data);
    throw new Error(tr("err.notPng", "不是有效的 PNG，无法写入编辑数据"));
}

export async function pngBytesOf(blob: Blob): Promise<Uint8Array> {
    return new Uint8Array(await blob.arrayBuffer());
}
