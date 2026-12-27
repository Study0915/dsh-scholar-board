<#
.SYNOPSIS
  一键安装或升级 dsh-scholar-board（从 GitHub Release 预构建 .tgz 包或本地 .tgz 文件安装）。

.EXAMPLE
  ./scripts/install.ps1
  ./scripts/install.ps1 -Profile desktop
  ./scripts/install.ps1 -Profile web -Tag v0.7.0
  ./scripts/install.ps1 -Profile web -File .\dsh-scholar-board-0.7.0.tgz
#>
[CmdletBinding()]
param(
  [ValidateSet('web', 'desktop')]
  [string]$Profile = 'web',
  [string]$Tag = '',
  [string]$File = '',
  [string]$Repo = 'Study0915/dsh-scholar-board'
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command dsh -ErrorAction SilentlyContinue)) {
  throw '未找到 dsh 命令，请先安装 DeepSeek Harness (>= 0.2.3-alpha.4)。'
}

if ($File -ne '') {
  $tgzPath = (Resolve-Path -LiteralPath $File).Path
  Write-Host "使用本地预构建包：$tgzPath"
} else {
  $apiUrl = if ($Tag -ne '') {
    "https://api.github.com/repos/$Repo/releases/tags/$Tag"
  } else {
    "https://api.github.com/repos/$Repo/releases/latest"
  }
  Write-Host "正在查询 $Repo 的发布包..."
  $headers = @{
    'User-Agent' = 'dsh-scholar-board-installer'
    'Accept'     = 'application/vnd.github+json'
  }
  $release = Invoke-RestMethod -Uri $apiUrl -Headers $headers
  $asset = $release.assets | Where-Object { $_.name -like 'dsh-scholar-board-*.tgz' } | Select-Object -First 1
  if ($null -eq $asset -or $asset.browser_download_url -notlike 'https://github.com/*') {
    throw "发布 $($release.tag_name) 中未找到学术看板预构建包。"
  }
  # pnpm 会把来源写进 profile，使用持久的发布地址。
  $tgzPath = $asset.browser_download_url
  Write-Host "使用发布包：$tgzPath"
}

Write-Host "正在向 DSH profile [$Profile] 安装插件（预构建包，无需本地编译）..."
& dsh plugin --profile $Profile add $tgzPath
if ($LASTEXITCODE -ne 0) {
  throw "dsh plugin add 执行失败，退出码：$LASTEXITCODE"
}
Write-Host "安装完成。重新启动或刷新 DSH ($Profile) 即可使用学术看板。"
