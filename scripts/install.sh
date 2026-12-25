#!/usr/bin/env bash
# 一键安装或升级 dsh-scholar-board（从 GitHub Release 预构建 .tgz 包或本地 .tgz 文件安装）。
# 用法：
#   ./scripts/install.sh [--profile web|desktop] [--tag vX.Y.Z] [--file path/to.tgz] [--repo owner/repo]
set -euo pipefail

PROFILE="web"
TAG=""
FILE=""
REPO="Study0915/dsh-scholar-board"

usage() {
  cat <<'EOF'
用法：./scripts/install.sh [选项]
  --profile <web|desktop>  目标 DSH profile（默认 web）
  --tag <vX.Y.Z>           指定发布标签（默认 latest）
  --file <path.tgz>        从本地预构建 .tgz 文件安装
  --repo <owner/repo>      GitHub 仓库（默认 Study0915/dsh-scholar-board）
  -h, --help               显示帮助
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --profile)
      PROFILE="${2:-}"
      shift 2
      ;;
    --tag)
      TAG="${2:-}"
      shift 2
      ;;
    --file)
      FILE="${2:-}"
      shift 2
      ;;
    --repo)
      REPO="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "未知参数：$1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if [ "$PROFILE" != "web" ] && [ "$PROFILE" != "desktop" ]; then
  echo "不支持的 profile：$PROFILE（仅支持 web 或 desktop）" >&2
  exit 2
fi

if ! command -v dsh >/dev/null 2>&1; then
  echo "未找到 dsh 命令，请先安装 DeepSeek Harness (>= 0.2.3-alpha.4)。" >&2
  exit 1
fi

TMPDIR_WORK=""
cleanup() {
  if [ -n "$TMPDIR_WORK" ] && [ -d "$TMPDIR_WORK" ]; then
    rm -rf "$TMPDIR_WORK"
  fi
}
trap cleanup EXIT

if [ -n "$FILE" ]; then
  if [ ! -f "$FILE" ]; then
    echo "找不到本地文件：$FILE" >&2
    exit 1
  fi
  TGZ_PATH="$(node -e 'process.stdout.write(require("node:path").resolve(process.argv[1]))' "$FILE")"
  echo "使用本地预构建包：$TGZ_PATH"
else
  if ! command -v curl >/dev/null 2>&1; then
    echo "未找到 curl，请安装 curl 或改用 --file 指定本地 .tgz。" >&2
    exit 1
  fi
  if ! command -v node >/dev/null 2>&1; then
    echo "未找到 node，无法解析 GitHub Release 元信息。" >&2
    exit 1
  fi
  if [ -n "$TAG" ]; then
    API_URL="https://api.github.com/repos/${REPO}/releases/tags/${TAG}"
  else
    API_URL="https://api.github.com/repos/${REPO}/releases/latest"
  fi
  echo "正在查询 ${REPO} 的发布包..."
  TMPDIR_WORK="$(mktemp -d)"
  RELEASE_JSON="${TMPDIR_WORK}/release.json"
  curl -fsSL \
    -H "User-Agent: dsh-scholar-board-installer" \
    -H "Accept: application/vnd.github+json" \
    "$API_URL" -o "$RELEASE_JSON"

  ASSET_INFO="$(node -e '
    const fs = require("node:fs");
    const rel = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const pick = assets.find((a) => /^dsh-scholar-board-.*\.tgz$/.test(a.name)) || assets.find((a) => /\.tgz$/.test(a.name));
    if (!pick || !pick.browser_download_url) {
      console.error(`发布 ${rel.tag_name || ""} 中未找到 .tgz 预构建包。`);
      process.exit(1);
    }
    process.stdout.write(`${rel.tag_name || ""}\t${pick.name}\t${pick.browser_download_url}`);
  ' "$RELEASE_JSON")"

  IFS=$'\t' read -r FOUND_TAG ASSET_NAME DOWNLOAD_URL <<<"$ASSET_INFO"
  TGZ_PATH="${TMPDIR_WORK}/${ASSET_NAME}"
  echo "正在下载 ${ASSET_NAME} (${FOUND_TAG})..."
  curl -fsSL -H "User-Agent: dsh-scholar-board-installer" "$DOWNLOAD_URL" -o "$TGZ_PATH"
fi

echo "正在向 DSH profile [${PROFILE}] 安装插件（预构建包，无需本地编译）..."
dsh plugin --profile "$PROFILE" add "$TGZ_PATH"
echo "安装完成。重新启动或刷新 DSH (${PROFILE}) 即可使用学术看板。"
