import {simd} from "wasm-feature-detect";
import {initEmscriptenModule} from "@jsquash/webp/utils";
import webpEncoder from "@jsquash/webp/codec/enc/webp_enc";
import webpEncoderSimd from "@jsquash/webp/codec/enc/webp_enc_simd";
import webpWasmUrl from "@jsquash/webp/codec/enc/webp_enc.wasm?url";
import webpSimdWasmUrl from "@jsquash/webp/codec/enc/webp_enc_simd.wasm?url";
import type {WebPModule} from "@jsquash/webp/codec/enc/webp_enc";
import {webpEncodeOptions} from "./webpOptions";

interface WebPEncodeRequest {
    id: number;
    pixels: ArrayBuffer;
    width: number;
    height: number;
    lossless: boolean;
}

let encoderPromise: Promise<WebPModule> | null = null;

function getEncoder(): Promise<WebPModule> {
    if (!encoderPromise) {
        encoderPromise = (async () => {
            const useSimd = await simd().catch(() => false);
            const response = await fetch(useSimd ? webpSimdWasmUrl : webpWasmUrl);
            if (!response.ok) throw new Error("WebP encoder initialization failed");
            const module = await WebAssembly.compile(await response.arrayBuffer());
            const initialized = await initEmscriptenModule(useSimd ? webpEncoderSimd : webpEncoder, module);
            if (!initialized) throw new Error("WebP encoder initialization failed");
            return initialized;
        })();
        void encoderPromise.catch(() => { encoderPromise = null; });
    }
    return encoderPromise;
}

const scope = self as unknown as {
    onmessage: ((event: MessageEvent<WebPEncodeRequest>) => void) | null;
    postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

scope.onmessage = async (event: MessageEvent<WebPEncodeRequest>) => {
    const {id, pixels, width, height, lossless} = event.data;
    try {
        const encoder = await getEncoder();
        const encoded = encoder.encode(
            new Uint8ClampedArray(pixels), width, height, webpEncodeOptions(lossless),
        );
        if (!encoded) throw new Error("WebP encoding failed");
        const buffer = encoded.slice().buffer as ArrayBuffer;
        scope.postMessage({id, buffer}, [buffer]);
    } catch (error) {
        scope.postMessage({id, error: error instanceof Error ? error.message : String(error)});
    }
};
