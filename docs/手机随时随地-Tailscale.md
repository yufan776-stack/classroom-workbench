手机随时随地使用（Tailscale + PWA）
====================================

目标：手机不在学校 Wi-Fi 时也能打开工作台、加分、改成绩；
等电脑开机并连通后，自动把手机的修改合并回电脑。

原理：
  手机上的“班级工作台”是一个可离线打开的 PWA（页面缓存在手机里），
  Tailscale 只负责在手机和办公电脑之间建一条私有加密通道。
  班级数据仍然只存在办公电脑的 data 目录，不经过云端存储。

需要准备：
  - 办公电脑（Windows 10/11，工作台能正常启动）
  - iPhone，安装 Tailscale（App Store）
  - 电脑和手机登录同一个 Tailscale 账号（免费个人版够用）
  - 电脑要开机，并保持“班级工作台”黑窗口运行，才能同步


一、电脑端设置（只做一次）
--------------------------
1. 安装 Tailscale：
   https://tailscale.com/download/windows
   安装后用同一个账号登录。

2. 打开 Tailscale 管理后台：
   https://login.tailscale.com/admin/dns
   - 开启 MagicDNS；
   - 找到 HTTPS Certificates，点 Enable HTTPS（默认是关闭的，必须开）。

3. 正常启动班级工作台（双击“2-启动班级工作台.bat”），
   确认浏览器能打开 http://localhost:8787 。

4. 打开 PowerShell 或命令提示符，执行：
   tailscale serve --bg --https=443 http://127.0.0.1:8787
   如果提示不认识 --bg，就用旧写法：
   tailscale serve https / http://127.0.0.1:8787

   如果提示找不到 tailscale 命令，用完整路径：
   "C:\Program Files\Tailscale\tailscale.exe" serve --bg --https=443 http://127.0.0.1:8787

5. 执行：
   tailscale serve status
   会显示一个地址，形如：
   https://你的电脑名.你的tailnet.ts.net/
   把这个地址记下来。注意不要加 :8787，Serve 已经走 443。

   想取消这个映射：
   tailscale serve reset


二、iPhone 端设置（只做一次）
-----------------------------
1. App Store 安装 Tailscale，用同一个账号登录，打开开关。
2. 用 Safari 打开上面那个 https://....ts.net 地址。
   - 必须用完整名字（带 .ts.net），短名字会报证书错误；
   - 不要用 http，也不要在地址后面加端口。
3. 页面正常打开后，点 Safari 底部“分享”→“添加到主屏幕”。
4. 以后从主屏幕图标打开即可，效果像一个 App。

测试离线：
  打开飞行模式（或关掉 Tailscale），从主屏幕打开工作台，
  页面应该仍能打开，顶部显示“离线模式 · 修改先存本机”。
  这时加分、改成绩都会先存手机。
  恢复网络和 Tailscale 后，打开 App 或切回前台，会自动合并同步。


三、日常使用
------------
- 电脑开机 + 工作台运行 + 手机 Tailscale 打开：
  不管手机在 4G、家里还是学校，都能实时同步，不必等回学校。
- 电脑关机 / 工作台没开：
  手机仍可离线打开和编辑；顶部显示离线。
  等电脑开机后再打开 App，自动合并。
- iPhone 没有后台同步：合并发生在你打开 App、切回前台时，
  不会在后台偷偷跑。修改完记得回来看一眼“已同步”。


四、常见问题
------------
1. 打开 ts.net 显示 502 / Bad Gateway
   - 电脑上的“班级工作台”黑窗口没开，或 8787 端口没监听。
   - 先启动工作台，再刷新。

2. 提示证书错误 / 不能启用 HTTPS
   - 回管理后台 DNS 页面，确认 MagicDNS 和 HTTPS Certificates 都已开启。
   - 地址必须用完整的 电脑名.tailnet.ts.net。

3. 手机连不上
   - 手机 Tailscale 开关是否打开、是否同一账号。
   - 学校 Wi-Fi 可能拦 VPN，切到手机流量试。
   - 电脑休眠会导致连不上：电源设置里把“睡眠”设为“从不”（插电时）。

4. 主屏幕打开后一直转圈 / 白屏
   - 先在 Safari 里打开一次 ts.net 地址，等页面加载完。
   - 删除主屏幕图标，重新“添加到主屏幕”。
   - 电脑端更新过版本时，联网打开一次让新页面缓存下来。

5. 离线修改会不会丢
   - 修改会先写手机 localStorage，并标记“待同步”；
     连上电脑后与电脑数据合并，再推回去。
   - iOS 可能清理长期不用的网站数据，重要数据仍建议每周导出 JSON 备份。

6. 安全
   - 只用 tailscale serve，不要用 tailscale funnel（funnel 会公开到公网）。
   - 不要把 Tailscale 账号邀请给无关的人；tailnet 里的设备默认可访问。
   - 数据仍在电脑；Tailscale 只做加密传输。
   - 证书会让电脑名出现在公开的证书透明度日志里，但不会暴露学生数据。
