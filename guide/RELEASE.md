# 发布与验收

## 发布源码

使用本地 Git 仓库时直接添加空仓库地址即可。使用源码压缩包时，在解压后的项目目录先运行以下命令。

```sh
git init -b main
git add .
git commit -m "Release Bencaoxin Pet 0.1.0"
```

确认仓库的可见性、署名和素材授权，检查 `git ls-files` 只列出预期文件。运行 `npm test`，再将下方地址中的 OWNER 替换为实际账号或组织。已设置 origin 的仓库可跳过第一行。

```sh
git remote add origin https://github.com/OWNER/bencaoxin-pet.git
git push -u origin main
```

在 GitHub 仓库设置里打开 **Pages**，选择 **Deploy from a branch → main → /docs** 并保存。部署完成后使用设置页面显示的网址，通常为 `https://OWNER.github.io/bencaoxin-pet/`。项目使用相对路径，保留末尾斜杠。详见 [GitHub Pages 发布源文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

仓库里的 [GitHub Actions](../.github/workflows/check.yml) 对推送和拉取请求执行测试与 Mac 编译，不自动发布应用或改动访问权限。工作流使用官方 [checkout](https://github.com/actions/checkout) 和 [setup-node](https://github.com/actions/setup-node)。

## 检查网页版

1. 用干净的浏览器会话打开 Pages 的项目网址。确认图标、树林和三个角色出现。
2. 在柿子页选一个答案，确认进度只增加一次。记一条观察，刷新，再点两次角色看看能否提起旧记录。
3. 切到鸡爪槭，点“落叶怎么做拓染？”。检查答复来自活动记录。另查“银杏为什么叫活化石？”，检查邱园条目。
4. 在浏览器允许时打开小窗，试打盹与唤醒。等缓存就绪后断网重载一次，检查本地卡片。测试手机窄屏和键盘焦点。

## 检查 Mac 包

```sh
bash macos/build.sh
./build/草木之间.app/Contents/MacOS/Grove --smoke-test
open "build/草木之间.app"
```

自检需要可用的 macOS 图形会话。页面初始化成功后会输出 ready 并退出。手动检查拖动、切换、展开、查出处和收回。打包脚本按当前架构生成 ZIP。源码发布和桌面二进制发布各自独立，本地试用包只做 ad hoc 签名，未使用 Developer ID 签名或 Apple 公证。对外分发前可另行准备签名、公证及适配架构。

## 更新

同步修改 package.json、关于页、Info.plist 及 sw.js 的版本。新增文件应列入缓存清单。不要上传 build、个人存档、签名材料、原站配置或社团内部文件。
