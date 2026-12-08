import {defaultOptions} from "@jsquash/webp/meta.js";
import type {WebPModule} from "@jsquash/webp/codec/enc/webp_enc";

export type WebPEncodeOptions = Parameters<WebPModule["encode"]>[3];

/** 交互保存优先速度；有损与无损都保持既定 q90，不降低画面质量策略。 */
export function webpEncodeOptions(lossless: boolean): WebPEncodeOptions {
    return {
        ...defaultOptions,
        quality: 90,
        method: 1,
        lossless: lossless ? 1 : 0,
        exact: 0,
        near_lossless: 100,
        alpha_quality: 100,
    };
}
