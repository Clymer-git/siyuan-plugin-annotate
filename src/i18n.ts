/**
 * 模块级翻译表。
 *
 * 编辑器自己有 this.t()/this.tf()，但 platform / persistence / imagePackage
 * 这些底层模块拿不到编辑器选项，抛出的错误信息会直接进入提示条。英文环境下
 * 必须让它们也能查同一张语言包，否则用户会看到「英文句子 + 中文原因」。
 *
 * 由插件 onload 与编辑器构造时注入；没有注入时退回中文原文。
 */
export type I18nVars = Record<string, string | number>;

let table: Record<string, unknown> | null = null;

/** 注入当前语言包（en.json / zh-CN.json 的整份对象） */
export function setI18n(next?: Record<string, unknown> | null): void {
    table = next ?? null;
}

/** 按 key 取译文并替换 {name} 占位符；缺键时用 fallback 原文 */
export function tr(key: string, fallback: string, vars?: I18nVars): string {
    const hit = table && typeof table[key] === "string" ? table[key] as string : "";
    let out = hit || fallback;
    if (vars) {
        for (const [name, value] of Object.entries(vars)) {
            out = out.split(`{${name}}`).join(String(value));
        }
    }
    return out;
}