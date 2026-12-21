#!/usr/bin/env python3
"""PR compliance checker for Thaumi_Tapestry-kubejs (Minecraft 26.1.2 / KubeJS 8).

Checks:
  ERROR (blocks PR):
    - JSON syntax across assets/, data/, config/
    - Forbidden `"replace": true` in Curios tags
    - Frozen Curios slots (only the 9 approved slots, no size > 1, no slot expansion APIs)
    - Protected files modified in PR without `maintainer-override` label
    - Client-only class imports (`net.minecraft.client.*`) in startup_scripts/ or server_scripts/
    - Replacement character (U+FFFD) encoding corruption in .js / .json files
    - Known 26.1.2 API bug: calling `.identifier()` on `Registry.getKey(obj)` (excludes `Map.Entry.getKey()`)

  WARN (advisory, does not block PR):
    - `config/web_server.json` committed with enabled=true or non-empty auth token
    - Rhino 2101.2.8 loop-body `const` declaration
    - `PlayerEvents.tick` without obvious `tickCount %` throttling
    - Script files spanning multiple namespaces modified in the same PR
    - Potential hardcoded player-name checks

In PR mode (--base / --head), findings are separated into:
  - 本次 PR 改动涉及 (emits GitHub annotations + top of Summary)
  - 仓库既有项 (pre-existing warnings do not spam PR annotations; folded in Summary)
"""

from __future__ import annotations

import argparse
import fnmatch
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Iterable

ALLOWED_CURIOS_SLOTS = {
    "head",
    "necklace",
    "back",
    "belt",
    "charm",
    "bracelet",
    "hands",
    "ring",
    "feet",
}

PROTECTED_PATTERNS = [
    "README.md",
    "README.txt",
    ".gitignore",
    ".github/*",
    ".github/**",
    "guide/*",
    "guide/**",
    "config/web_server.json",
]

JS_DIRS = ("startup_scripts", "server_scripts", "client_scripts")
NON_CLIENT_JS_DIRS = ("startup_scripts", "server_scripts")

GHA_MODE = os.environ.get("GITHUB_ACTIONS") == "true"
errors: list[tuple[str, int | None, str]] = []
warnings: list[tuple[str, int | None, str]] = []


def add_error(path: str, line: int | None, msg: str) -> None:
    errors.append((path, line, msg))


def add_warn(path: str, line: int | None, msg: str) -> None:
    warnings.append((path, line, msg))


def strip_js_comments(line: str) -> str:
    """Roughly strip single-line // comments outside quotes."""
    in_str: str | None = None
    i = 0
    while i < len(line):
        ch = line[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == in_str:
                in_str = None
        else:
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "/" and i + 1 < len(line) and line[i + 1] == "/":
                return line[:i]
        i += 1
    return line


def iter_files(roots: Iterable[str], suffixes: tuple[str, ...]) -> list[Path]:
    found: list[Path] = []
    for root in roots:
        rp = Path(root)
        if not rp.exists():
            continue
        for dirpath, dirnames, filenames in os.walk(rp):
            dirnames[:] = [d for d in sorted(dirnames) if d != ".git"]
            for fn in sorted(filenames):
                if fn.endswith(suffixes):
                    found.append(Path(dirpath) / fn)
    return found


def is_protected(rel_path: str) -> bool:
    norm = rel_path.replace("\\", "/")
    for pat in PROTECTED_PATTERNS:
        if fnmatch.fnmatch(norm, pat):
            return True
    return False


def get_changed_files(base: str, head: str) -> list[str]:
    cmd = ["git", "diff", "--name-only", "--diff-filter=ACMRTD", f"{base}...{head}"]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        cmd_fallback = ["git", "diff", "--name-only", f"{base}..{head}"]
        res = subprocess.run(cmd_fallback, capture_output=True, text=True, check=True)
    return [line.strip().replace("\\", "/") for line in res.stdout.splitlines() if line.strip()]


def check_json_files(json_files: list[Path]) -> dict[Path, object]:
    parsed: dict[Path, object] = {}
    for p in json_files:
        rel = p.as_posix()
        try:
            text = p.read_text(encoding="utf-8")
        except UnicodeDecodeError as exc:
            add_error(rel, None, f"UTF-8 解码失败: {exc}")
            continue
        if "\ufffd" in text:
            add_error(rel, None, "检测到编码损坏字符 (U+FFFD)")
        try:
            parsed[p] = json.loads(text)
        except json.JSONDecodeError as exc:
            add_error(rel, exc.lineno, f"JSON 语法错误: {exc.msg} (列 {exc.colno})")
    return parsed


def check_curios_rules(parsed_json: dict[Path, object]) -> None:
    for p, data in parsed_json.items():
        rel = p.as_posix()
        parts = rel.split("/")

        # 1) Curios tags: forbid replace: true and unknown slot filenames
        if (
            len(parts) >= 5
            and parts[0] == "data"
            and parts[2] == "tags"
            and parts[1] == "curios"
        ) or ("/curios/tags/" in rel):
            if isinstance(data, dict) and data.get("replace") is True:
                add_error(rel, None, 'Curios 标签禁止使用 "replace": true')
            if len(parts) == 5 and parts[1] == "curios" and parts[2] == "tags" and parts[3] == "item":
                slot = p.stem
                if slot not in ALLOWED_CURIOS_SLOTS:
                    add_error(
                        rel,
                        None,
                        f"不允许新增 Curios 槽位标签 `{slot}`（仅允许冻结的 9 个槽位: {sorted(ALLOWED_CURIOS_SLOTS)}）",
                    )

        # 2) data/<ns>/curios/slots/<slot>.json: forbid unknown slot names and size > 1
        if len(parts) == 5 and parts[0] == "data" and parts[2] == "curios" and parts[3] == "slots":
            slot = p.stem
            if slot not in ALLOWED_CURIOS_SLOTS:
                add_error(
                    rel,
                    None,
                    f"不允许新增自定义 Curios 槽位 `{slot}`（仅允许冻结的 9 个槽位）",
                )
            if isinstance(data, dict) and "size" in data:
                size_val = data["size"]
                if isinstance(size_val, (int, float)) and size_val > 1:
                    add_error(rel, None, f"禁止调大 Curios 槽位 `{slot}` 的 size（当前 {size_val} > 1）")

        # 3) data/<ns>/curios/entities/*.json: forbid referencing unknown slots
        if len(parts) == 5 and parts[0] == "data" and parts[2] == "curios" and parts[3] == "entities":
            if isinstance(data, dict) and isinstance(data.get("slots"), list):
                for s in data["slots"]:
                    if isinstance(s, str) and s not in ALLOWED_CURIOS_SLOTS:
                        add_error(rel, None, f"entities 配置引用了未批准的 Curios 槽位 `{s}`")


def check_web_server_config(parsed_json: dict[Path, object]) -> None:
    cfg = Path("config/web_server.json")
    if cfg not in parsed_json:
        return
    data = parsed_json[cfg]
    if isinstance(data, dict):
        if data.get("enabled") is True or (isinstance(data.get("auth"), str) and data.get("auth")):
            add_warn(
                cfg.as_posix(),
                None,
                "仓库中提交了启用状态或含明文 auth 令牌的 config/web_server.json，建议移除并加入 .gitignore",
            )


def check_js_files(js_files: list[Path]) -> None:
    # Matches Registry.getKey(non_empty_arg).identifier() including 1 level of nested parens,
    # while skipping Map.Entry.getKey().identifier() (no args) where ResourceKey.identifier() is valid.
    reg_getkey_ident_rx = re.compile(r"\.getKey\((?:[^()]+|\([^()]*\))+\)\s*\.identifier\s*\(")
    reg_getkey_assign_rx = re.compile(
        r"\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^\n;]*\.getKey\((?:[^()]+|\([^()]*\))+\)"
    )
    slot_expand_rx = re.compile(r"\b(addSlotModifier|SlotAttribute)\b")
    player_name_rx = re.compile(r"\bgetGameProfile\b|\bplayer\.username\b")
    client_rx = re.compile(r"\bnet\.minecraft\.client\.")

    for p in js_files:
        rel = p.as_posix()
        is_non_client = rel.startswith(tuple(d + "/" for d in NON_CLIENT_JS_DIRS))
        try:
            text = p.read_text(encoding="utf-8")
        except UnicodeDecodeError as exc:
            add_error(rel, None, f"UTF-8 解码失败: {exc}")
            continue

        if "\ufffd" in text:
            add_error(rel, None, "检测到编码损坏字符 (U+FFFD)")

        lines = text.splitlines()
        loop_indents: list[int] = []
        recent_reg_keys: dict[str, int] = {}

        for idx, raw in enumerate(lines, 1):
            code = strip_js_comments(raw)
            stripped = code.strip()
            if not stripped:
                continue

            if is_non_client and client_rx.search(code):
                add_error(rel, idx, "startup_scripts / server_scripts 中禁止引用客户端类 net.minecraft.client.*")

            if slot_expand_rx.search(code):
                add_error(rel, idx, "检测到疑似扩容 Curios 槽位的 API 调用 (addSlotModifier / SlotAttribute)")

            if reg_getkey_ident_rx.search(code):
                add_error(rel, idx, "26.1.2 中 Registry.getKey(obj) 直接返回 Identifier，请勿再调用 .identifier()")

            # Track variables assigned from Registry.getKey(arg) and flag var.identifier() nearby
            m_assign = reg_getkey_assign_rx.search(code)
            if m_assign:
                recent_reg_keys[m_assign.group(1)] = idx
            for var_name, assign_line in list(recent_reg_keys.items()):
                if idx - assign_line > 5:
                    del recent_reg_keys[var_name]
                elif re.search(rf"\b{re.escape(var_name)}\.identifier\s*\(", code):
                    add_error(
                        rel,
                        idx,
                        f"26.1.2 中 Registry.getKey() 返回 Identifier，请改为 String({var_name}) 而不是 {var_name}.identifier()",
                    )

            if player_name_rx.search(code):
                add_warn(rel, idx, "检测到玩家名读取（请人工确认未实现“挑人”/不公平机制）")

            # Check Rhino 2101.2.8 loop-body const
            indent = len(raw) - len(raw.lstrip())
            while loop_indents and indent <= loop_indents[-1]:
                loop_indents.pop()
            if re.match(r"^(for|while)\s*\(", stripped):
                loop_indents.append(indent)
            elif loop_indents and re.match(r"^const\s+", stripped):
                add_warn(rel, idx, "Rhino 2101.2.8 兼容提醒：循环体内建议将 const 改为 var")

        # Check unthrottled PlayerEvents.tick
        for m in re.finditer(r"PlayerEvents\.tick\s*\(", text):
            line_no = text.count("\n", 0, m.start()) + 1
            window = "\n".join(lines[max(0, line_no - 1) : line_no + 8])
            if "tickCount" not in window:
                add_warn(rel, line_no, "PlayerEvents.tick 未检测到明显的 tickCount % 节流，请确认符合 10~20 tick 规范")


def check_pr_diff(base: str, head: str, override: bool) -> list[str]:
    changed = get_changed_files(base, head)
    if not changed:
        return []

    protected_hits = [f for f in changed if is_protected(f)]
    if protected_hits:
        for f in protected_hits:
            if override:
                add_warn(f, None, "已携带 maintainer-override 标签，放行受保护文件修改")
            else:
                add_error(f, None, "禁止越界修改受保护文件（维护者确认后可添加 `maintainer-override` 标签放行）")

    # Advisory: warn when a PR touches scripts under multiple author prefixes
    prefixes: set[str] = set()
    for f in changed:
        parts = f.split("/")
        if len(parts) == 2 and parts[0] in JS_DIRS and parts[1].endswith(".js"):
            stem = parts[1][:-3]
            if stem == "main":
                add_warn(f, None, "PR 修改了公共入口文件 main.js，请确认不会与其他人冲突")
                continue
            prefix = stem.split("_", 1)[0]
            prefixes.add(prefix)
    if len(prefixes) > 1:
        add_warn(
            "(PR)",
            None,
            f"本次 PR 修改了多个前缀的脚本 ({', '.join(sorted(prefixes))})，请确认未误改他人饰品文件",
        )
    return changed


def partition_by_pr(
    items: list[tuple[str, int | None, str]], changed_set: set[str]
) -> tuple[list[tuple[str, int | None, str]], list[tuple[str, int | None, str]]]:
    pr_items: list[tuple[str, int | None, str]] = []
    repo_items: list[tuple[str, int | None, str]] = []
    for item in items:
        path = item[0]
        if path == "(PR)" or path in changed_set:
            pr_items.append(item)
        else:
            repo_items.append(item)
    return pr_items, repo_items


def fmt_gha_loc(path: str, line: int | None) -> str:
    if path == "(PR)":
        return ""
    return f"file={path}" + (f",line={line}" if line else "")


def build_markdown_summary(
    is_pr: bool,
    pr_errors: list[tuple[str, int | None, str]],
    repo_errors: list[tuple[str, int | None, str]],
    pr_warnings: list[tuple[str, int | None, str]],
    repo_warnings: list[tuple[str, int | None, str]],
) -> str:
    parts: list[str] = []
    if is_pr:
        parts.append("## PR 自动检查结果\n\n")
        parts.append(
            f"- **本次 PR 改动**：阻断项 `{len(pr_errors)}` · 提醒项 `{len(pr_warnings)}`\n"
        )
        parts.append(
            f"- **仓库既有项（非本次 PR 修改）**：阻断项 `{len(repo_errors)}` · 提醒项 `{len(repo_warnings)}`\n\n"
        )
        parts.append("### 本次 PR 改动检查\n\n")
        if not pr_errors and not pr_warnings:
            parts.append("✅ 本次 PR 改动未发现阻断项或提醒项。\n\n")
        else:
            if pr_errors:
                parts.append("#### ❌ 阻断项\n\n")
                for path, line, msg in pr_errors:
                    loc = f"`{path}:{line}`" if line else f"`{path}`"
                    parts.append(f"- {loc}：{msg}\n")
                parts.append("\n")
            if pr_warnings:
                parts.append("#### ⚠️ 提醒项\n\n")
                for path, line, msg in pr_warnings:
                    loc = f"`{path}:{line}`" if line else f"`{path}`"
                    parts.append(f"- {loc}：{msg}\n")
                parts.append("\n")

        if repo_errors or repo_warnings:
            parts.append("### 仓库既有项（非本次 PR 修改）\n\n")
            if repo_errors:
                parts.append("#### ❌ 阻断项\n\n")
                for path, line, msg in repo_errors:
                    loc = f"`{path}:{line}`" if line else f"`{path}`"
                    parts.append(f"- {loc}：{msg}\n")
                parts.append("\n")
            if repo_warnings:
                parts.append(
                    f"<details>\n<summary>⚠️ 仓库既有提醒（{len(repo_warnings)} 条，不计入本次 PR）</summary>\n\n"
                )
                for path, line, msg in repo_warnings:
                    loc = f"`{path}:{line}`" if line else f"`{path}`"
                    parts.append(f"- {loc}：{msg}\n")
                parts.append("\n</details>\n\n")
    else:
        parts.append("## 仓库全量检查结果\n\n")
        parts.append(f"- **阻断项 (ERROR)**: {len(errors)}\n")
        parts.append(f"- **提醒项 (WARN)**: {len(warnings)}\n\n")
        if errors:
            parts.append("### ❌ 阻断项\n\n")
            for path, line, msg in errors:
                loc = f"`{path}:{line}`" if line else f"`{path}`"
                parts.append(f"- {loc}：{msg}\n")
            parts.append("\n")
        if warnings:
            parts.append("### ⚠️ 提醒项\n\n")
            for path, line, msg in warnings:
                loc = f"`{path}:{line}`" if line else f"`{path}`"
                parts.append(f"- {loc}：{msg}\n")
            parts.append("\n")
    return "".join(parts)


def emit_report(changed_files: list[str] | None, summary_out: str | None = None) -> None:
    is_pr = changed_files is not None
    changed_set = set(changed_files or [])

    if is_pr:
        pr_errors, repo_errors = partition_by_pr(errors, changed_set)
        pr_warnings, repo_warnings = partition_by_pr(warnings, changed_set)
    else:
        pr_errors, repo_errors = errors, []
        pr_warnings, repo_warnings = warnings, []

    if GHA_MODE:
        for path, line, msg in pr_errors:
            loc = fmt_gha_loc(path, line)
            print(f"::error {loc}::[本次PR] {msg}" if loc else f"::error::[本次PR] {msg}")
        for path, line, msg in repo_errors:
            loc = fmt_gha_loc(path, line)
            print(f"::error {loc}::[仓库既有] {msg}" if loc else f"::error::[仓库既有] {msg}")
        # Only annotate warnings for files touched in this PR (or all files in --all mode)
        for path, line, msg in pr_warnings:
            loc = fmt_gha_loc(path, line)
            prefix = "[本次PR] " if is_pr else ""
            print(f"::warning {loc}::{prefix}{msg}" if loc else f"::warning::{prefix}{msg}")
        if is_pr and repo_warnings:
            print(f"ℹ️ 另有 {len(repo_warnings)} 条仓库既有 WARN（未在本次 PR 修改，详情见 Summary 折叠区）。")
    else:
        if is_pr:
            print(f"=== 本次 PR 改动：ERROR ({len(pr_errors)}) / WARN ({len(pr_warnings)}) ===")
            for path, line, msg in pr_errors:
                loc = f"{path}:{line}" if line else path
                print(f"  [ERROR] {loc}: {msg}")
            for path, line, msg in pr_warnings:
                loc = f"{path}:{line}" if line else path
                print(f"  [WARN]  {loc}: {msg}")
            print(f"\n=== 仓库既有项（非本次 PR 修改）：ERROR ({len(repo_errors)}) / WARN ({len(repo_warnings)}) ===")
            for path, line, msg in repo_errors:
                loc = f"{path}:{line}" if line else path
                print(f"  [ERROR] {loc}: {msg}")
            for path, line, msg in repo_warnings:
                loc = f"{path}:{line}" if line else path
                print(f"  [WARN]  {loc}: {msg}")
        else:
            print(f"=== ERROR ({len(errors)}) ===")
            for path, line, msg in errors:
                loc = f"{path}:{line}" if line else path
                print(f"  [ERROR] {loc}: {msg}")
            print(f"\n=== WARN ({len(warnings)}) ===")
            for path, line, msg in warnings:
                loc = f"{path}:{line}" if line else path
                print(f"  [WARN]  {loc}: {msg}")

    summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_path or summary_out:
        md = build_markdown_summary(is_pr, pr_errors, repo_errors, pr_warnings, repo_warnings)
        if summary_path:
            with open(summary_path, "a", encoding="utf-8") as fp:
                fp.write(md)
        if summary_out:
            out_path = Path(summary_out)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(md, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--all", action="store_true", help="Scan entire repository")
    parser.add_argument("--base", help="Base git ref/sha for PR diff")
    parser.add_argument("--head", help="Head git ref/sha for PR diff")
    parser.add_argument("--summary-out", help="Write Markdown summary report to this file path")
    args = parser.parse_args()

    override = os.environ.get("PR_OVERRIDE", "").lower() == "true"

    changed_files: list[str] | None = None
    if args.base and args.head:
        changed_files = check_pr_diff(args.base, args.head, override)

    json_files = iter_files(["assets", "data", "config"], (".json",))
    parsed_json = check_json_files(json_files)
    check_curios_rules(parsed_json)
    check_web_server_config(parsed_json)

    js_files = iter_files(JS_DIRS, (".js",))
    check_js_files(js_files)

    emit_report(changed_files, args.summary_out)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())