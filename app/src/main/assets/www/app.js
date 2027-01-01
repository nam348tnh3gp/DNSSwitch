/* DNSSwitch WebUI 逻辑
 * 契约见 WebAppInterface.kt：
 *  - getConfig()/saveConfig(json)/startVpn()/requestVpnConsent()/stopVpn()
 *  - getStatus()/getLogs()/clearLogs()/testChannel(type)/getUiMode()/openBatterySettings()/getAppVersion()
 *  - 原生推送：window.onNativeStatus(jsonStr) 每 1.2s；window.onNativeEvent(name)
 */
(function () {
  'use strict';


  /* ---------------- 简体中文 / English / Tiếng Việt ---------------- */
  var LANGS = ['zh', 'en', 'vi'];
  var langNames = { zh: '中文', en: 'English', vi: 'Tiếng Việt' };
  var language = 'zh';
  var translations = {
    '免费 · 无广告 · 加密 DNS 客户端':['Free · Ad-free · Encrypted DNS client','Miễn phí · Không quảng cáo · DNS mã hóa'],
    '传统 DNS + DoH / DoT / ODoH 并行':['Traditional DNS + DoH / DoT / ODoH','DNS truyền thống + DoH / DoT / ODoH'],
    '已停止':['Stopped','Đã dừng'],
    '预览模式：未检测到原生桥（NativeBridge），仅可查看界面。请在 Android 应用内使用。':['Preview mode: NativeBridge not detected. View-only; use the Android app.','Chế độ xem trước: không tìm thấy NativeBridge. Chỉ xem giao diện; hãy dùng ứng dụng Android.'],
    '启动 DNS 服务':['Start DNS service','Khởi động dịch vụ DNS'],
    '服务已停止':['Service stopped','Dịch vụ đã dừng'],
    '传统 DNS':['Traditional DNS','DNS truyền thống'],
    'UDP / TCP，IPv4 与 IPv6 地址可分别设置，端口完全自定义':['UDP / TCP; configure IPv4 and IPv6 addresses separately with a custom port','UDP / TCP; cấu hình riêng địa chỉ IPv4 và IPv6, tùy chỉnh cổng'],
    '启用传统 DNS':['Enable traditional DNS','Bật DNS truyền thống'],
    'DNS 服务器（IPv4）':['DNS server (IPv4)','Máy chủ DNS (IPv4)'],
    '端口':['Port','Cổng'],
    'DNS 服务器（IPv6，可选）':['DNS server (IPv6, optional)','Máy chủ DNS (IPv6, tùy chọn)'],
    '协议':['Protocol','Giao thức'],
    '阿里 223.5.5.5':['AliDNS 223.5.5.5','AliDNS 223.5.5.5'],
    '腾讯 119.29.29.29':['Tencent 119.29.29.29','Tencent 119.29.29.29'],
    '＋ 存为预设':['＋ Save preset','＋ Lưu cấu hình mẫu'],
    '管理预设':['Manage presets','Quản lý cấu hình mẫu'],
    '自定义 URL，可带端口，如 https://dns.alidns.com:8443/dns-query':['Custom URL, including a port, e.g. https://dns.alidns.com:8443/dns-query','URL tùy chỉnh, có thể kèm cổng, ví dụ https://dns.alidns.com:8443/dns-query'],
    '启用 DoH':['Enable DoH','Bật DoH'],
    '阿里':['AliDNS','AliDNS'],
    '腾讯':['Tencent','Tencent'],
    'TLS 加密，默认端口 853；可填主机名（如 dns.alidns.com）或 IP':['TLS encrypted; default port 853. Enter a hostname (e.g. dns.alidns.com) or IP','Mã hóa TLS; cổng mặc định 853. Nhập tên máy chủ (ví dụ dns.alidns.com) hoặc IP'],
    '启用 DoT':['Enable DoT','Bật DoT'],
    'DoT 服务器（主机名 / IPv4）':['DoT server (hostname / IPv4)','Máy chủ DoT (tên máy chủ / IPv4)'],
    'DoT 服务器（IPv6，可选）':['DoT server (IPv6, optional)','Máy chủ DoT (IPv6, tùy chọn)'],
    '启用 ODoH':['Enable ODoH','Bật ODoH'],
    '双跳隐私 DNS：Proxy 不读取查询内容，Target 不直接获知客户端 IP。需要可用的 HTTPS ODoH Proxy/Target。':['Two-hop private DNS: the proxy cannot read queries and the target does not directly see the client IP. Requires a working HTTPS ODoH proxy/target.','DNS riêng tư hai chặng: Proxy không đọc được truy vấn, Target không trực tiếp biết IP máy khách. Cần ODoH Proxy/Target HTTPS đang hoạt động.'],
    'Target URL（解析器地址，用于获取公钥）':['Target URL (resolver endpoint; used to fetch the public key)','URL Target (địa chỉ bộ phân giải; dùng để lấy khóa công khai)'],
    'Proxy URL（可留空＝直连 Target）':['Proxy URL (leave empty = connect to the Target directly)','URL Proxy (để trống = kết nối thẳng tới Target)'],
    'Proxy 引导 IP（可选，逗号分隔）':['Proxy bootstrap IPs (optional, comma separated)','IP khởi tạo của Proxy (tùy chọn, ngăn cách bằng dấu phẩy)'],
    '双跳模式：Proxy 看得到你的 IP 但看不到查询内容，Target 看得到查询内容但看不到你的 IP。':['Two-hop mode: the Proxy sees your IP but not the query; the Target sees the query but not your IP.','Chế độ hai chặng: Proxy thấy IP của bạn nhưng không thấy truy vấn; Target thấy truy vấn nhưng không thấy IP của bạn.'],
    '直连模式：未填 Proxy，Target 能同时看到你的 IP 和查询（失去 ODoH 的隐私分离）。':['Direct mode: no Proxy set, so the Target sees both your IP and the query (the ODoH privacy split is lost).','Chế độ trực tiếp: chưa đặt Proxy nên Target thấy cả IP lẫn truy vấn của bạn (mất lợi ích tách quyền riêng tư của ODoH).'],
    'ODoH 需要 Target URL':['ODoH needs a Target URL','ODoH cần URL Target'],
    '分流策略':['Routing strategy','Chiến lược định tuyến'],
    '多条通道可同时启用、共同生效，不是二选一':['Multiple channels can run together; this is not an either/or choice','Có thể bật nhiều kênh cùng lúc, không phải chỉ chọn một'],
    '全部走传统 DNS':['Traditional DNS only','Chỉ dùng DNS truyền thống'],
    '所有查询都通过传统 DNS（UDP/TCP）解析':['Resolve all queries via traditional DNS (UDP/TCP)','Phân giải mọi truy vấn qua DNS truyền thống (UDP/TCP)'],
    '全部走 DoH':['DoH only','Chỉ dùng DoH'],
    '所有查询都通过 DoH（HTTPS）解析':['Resolve all queries via DoH (HTTPS)','Phân giải mọi truy vấn qua DoH (HTTPS)'],
    '全部走 DoT':['DoT only','Chỉ dùng DoT'],
    '所有查询都通过 DoT（TLS 853）解析':['Resolve all queries via DoT (TLS 853)','Phân giải mọi truy vấn qua DoT (TLS 853)'],
    '全部走 ODoH':['ODoH only','Chỉ dùng ODoH'],
    '所有查询只通过 ODoH（HPKE + 双跳）解析；失败时不回退，避免 DNS 泄漏':['Resolve all queries only via ODoH (HPKE + two hops); never fall back on failure, preventing DNS leaks','Chỉ phân giải qua ODoH (HPKE + hai chặng); không chuyển dự phòng khi lỗi để tránh rò rỉ DNS'],
    '智能分流（故障转移）':['Smart routing (failover)','Định tuyến thông minh (dự phòng)'],
    '按优先级依次尝试已启用通道：ODoH → DoH → DoT → 传统 DNS，某条失败自动切换':['Try enabled channels in order: ODoH → DoH → DoT → traditional DNS; automatically switch on failure','Thử các kênh theo thứ tự: ODoH → DoH → DoT → DNS truyền thống; tự chuyển khi lỗi'],
    '并行竞速':['Parallel race','Đua song song'],
    '未启用 ODoH 时并行查询已启用通道；启用 ODoH 时仅查询 ODoH，避免策略绕过':['Race enabled channels when ODoH is off; when ODoH is enabled, use ODoH only to prevent policy bypass','Đua các kênh khi tắt ODoH; khi bật ODoH, chỉ dùng ODoH để tránh bỏ qua chính sách lọc'],
    '运行状态':['Runtime status','Trạng thái hoạt động'],
    'VPN 运行状态与各通道实时统计':['VPN status and live channel statistics','Trạng thái VPN và thống kê kênh theo thời gian thực'],
    '已处理查询':['Queries processed','Truy vấn đã xử lý'],
    '测试':['Test','Kiểm tra'],
    '保持后台运行':['Keep running in background','Duy trì chạy nền'],
    '部分厂商系统会杀后台。建议将本应用加入电池优化白名单，并锁定后台任务，避免 VPN 被中断。':['Some device vendors kill background apps. Exempt this app from battery optimization and lock it in recents to avoid VPN interruptions.','Một số hệ thống tự tắt ứng dụng nền. Hãy miễn trừ tối ưu pin và khóa ứng dụng trong danh sách gần đây để tránh ngắt VPN.'],
    '打开电池优化设置 →':['Open battery optimization settings →','Mở cài đặt tối ưu pin →'],
    '最近 0 条查询':['0 recent queries','0 truy vấn gần đây'],
    '清空':['Clear','Xóa'],
    '暂无查询记录':['No query records yet','Chưa có bản ghi truy vấn'],
    '启动服务后，DNS 查询记录会显示在这里':['DNS query records will appear here after the service starts','Bản ghi truy vấn DNS sẽ xuất hiện ở đây sau khi khởi động dịch vụ'],
    '✓ 完全免费 · 无广告 · 无广告 SDK':['✓ Completely free · No ads · No ad SDK','✓ Hoàn toàn miễn phí · Không quảng cáo · Không SDK quảng cáo'],
    '核心特性':['Key features','Tính năng chính'],
    '自定义端口':['Custom port','Cổng tùy chỉnh'],
    '支持':['Supported','Có hỗ trợ'],
    '数据收集':['Data collection','Thu thập dữ liệu'],
    '不收集任何 DNS 数据':['No DNS data collected','Không thu thập dữ liệu DNS'],
    '开源协议':['License','Giấy phép'],
    '检查更新':['Check for updates','Kiểm tra cập nhật'],
    '检查':['Check','Kiểm tra'],
    '下载源':['Download source','Nguồn tải xuống'],
    '自动':['Auto','Tự động'],
    '查看隐私政策 →':['View privacy policy →','Xem chính sách quyền riêng tư →'],
    '配置':['Settings','Cấu hình'],
    '日志':['Logs','Nhật ký'],
    '关于':['About','Giới thiệu'],
    '需要 VPN 权限':['VPN permission required','Cần quyền VPN'],
    '暂不':['Not now','Để sau'],
    '去授权':['Grant permission','Cấp quyền'],
    '预设管理':['Preset manager','Quản lý cấu hình mẫu'],
    '把常用的 DNS / DoH / DoT 服务器存成预设，随时一键切换。也可从 txt 文件批量导入。':['Save frequently used DNS / DoH / DoT servers as presets for one-tap switching, or import them from a TXT file.','Lưu máy chủ DNS / DoH / DoT thường dùng thành cấu hình mẫu để chuyển nhanh, hoặc nhập hàng loạt từ tệp TXT.'],
    '全部':['All','Tất cả'],
    '还没有自定义预设':['No custom presets yet','Chưa có cấu hình mẫu tùy chỉnh'],
    '从 txt 文件导入':['Import from TXT file','Nhập từ tệp TXT'],
    '选择 txt 文件':['Choose TXT file','Chọn tệp TXT'],
    '导入粘贴文本':['Import pasted text','Nhập văn bản đã dán'],
    '完成':['Done','Hoàn tất'],
    '存为预设':['Save as preset','Lưu thành cấu hình mẫu'],
    '给这条服务器起个名字，之后可在对应通道卡片一键切换。同名同分类的预设会自动合并（IPv4 / IPv6 互补）。':['Name this server to switch to it quickly later. Presets with the same name and type are merged (complementary IPv4 / IPv6).','Đặt tên cho máy chủ để chuyển nhanh sau này. Cấu hình cùng tên và loại sẽ được gộp (bổ sung IPv4 / IPv6).'],
    '名称':['Name','Tên'],
    '取消':['Cancel','Hủy'],
    '保存':['Save','Lưu'],
    '以后再说':['Later','Để sau'],
    '下载更新':['Download update','Tải bản cập nhật'],
    '预览模式：配置不会保存':['Preview mode: settings are not saved','Chế độ xem trước: cấu hình không được lưu'],
    '请先启用对应通道':['Enable this channel first','Vui lòng bật kênh này trước'],
    '已填入 ': ['Filled in: ', 'Đã điền: '],
    '已应用预设「': ['Applied preset "', 'Đã áp dụng cấu hình mẫu "'],
    '」': ['"', '"'],
    '请先填写 DNS 服务器地址':['Enter a DNS server address first','Vui lòng nhập địa chỉ máy chủ DNS trước'],
    '请先填写 DoH URL':['Enter a DoH URL first','Vui lòng nhập URL DoH trước'],
    '请先填写 DoT 服务器':['Enter a DoT server first','Vui lòng nhập máy chủ DoT trước'],
    '预览模式不支持检查更新':['Updates are unavailable in preview mode','Không thể kiểm tra cập nhật ở chế độ xem trước'],
    '检查中…':['Checking…','Đang kiểm tra…'],
    '检查结果解析失败':['Could not parse update result','Không thể đọc kết quả cập nhật'],
    '检查更新失败':['Update check failed','Kiểm tra cập nhật thất bại'],
    '已是最新版本 v':['Already up to date, v','Đã là phiên bản mới nhất v'],
    '发现新版本 v':['New version found, v','Phát hiện phiên bản mới v'],
    '当前 v':['Current v','Hiện tại v'],
    ' · 下载源：':[' · Source: ',' · Nguồn tải: '],
    '（本次发布未提供更新说明）':['(No release notes provided)','(Không có ghi chú phát hành)'],
    '预览模式不支持下载':['Downloads are unavailable in preview mode','Không thể tải ở chế độ xem trước'],
    '已开始下载，完成后会提示安装':['Download started. You will be prompted to install when complete.','Đã bắt đầu tải. Bạn sẽ được nhắc cài đặt khi hoàn tất.'],
    '未运行':['Not running','Chưa chạy'],
    '预览模式不可用':['Unavailable in preview mode','Không khả dụng ở chế độ xem trước'],
    '预览模式不支持导入':['Import is unavailable in preview mode','Không thể nhập ở chế độ xem trước'],
    '预览模式不支持选择文件，请用下方粘贴导入':['File selection is unavailable in preview mode. Paste the list below instead.','Không thể chọn tệp ở chế độ xem trước. Hãy dán danh sách bên dưới.'],
    '预览模式：请在 Android 应用内启动':['Preview mode: start the service in the Android app','Chế độ xem trước: hãy khởi động dịch vụ trong ứng dụng Android'],
    '预览模式：下载源不会保存':['Preview mode: download source will not be saved','Chế độ xem trước: nguồn tải xuống sẽ không được lưu'],
    '正在停止 DNS 服务…':['Stopping DNS service…','Đang dừng dịch vụ DNS…'],
    '服务已在运行':['Service is already running','Dịch vụ đang chạy'],
    '正在启动…':['Starting…','Đang khởi động…'],
    '启动失败，请重试':['Failed to start. Please try again.','Khởi động thất bại. Vui lòng thử lại.'],
    '运行中':['Running','Đang chạy'],
    '启动失败':['Start failed','Khởi động thất bại'],
    '停止 DNS 服务':['Stop DNS service','Dừng dịch vụ DNS'],
    '服务运行中':['Service running','Dịch vụ đang chạy'],
    '生效通道：':['Active channels: ','Kênh đang hoạt động: '],
    '失败':['Failures','Lỗi'],
    ' · 均 ':[' · avg. ',' · TB '],
    'DNS 服务已启动':['DNS service started','Dịch vụ DNS đã khởi động'],
    '未获得 VPN 授权，服务未启动':['VPN permission was not granted; service not started','Chưa cấp quyền VPN; dịch vụ chưa khởi động'],
    'DNS 服务已停止':['DNS service stopped','Dịch vụ DNS đã dừng'],
    '最近 ':['Recent ','Gần đây '],
    ' 条查询':[' queries',' truy vấn'],
    '系统':['System','Hệ thống'],
    '全部通道失败':['All channels failed','Tất cả kênh đều thất bại'],
    '日志已清空':['Logs cleared','Đã xóa nhật ký'],
    '已清空（预览）':['Cleared (preview)','Đã xóa (xem trước)'],
    '测试失败：无法调用':['Test failed: could not invoke test','Kiểm tra thất bại: không thể thực hiện'],
    ' 测试通过：':[' test passed: ',' kiểm tra thành công: '],
    ' 可达，但':[' reachable, but ',' có thể truy cập, nhưng '],
    '无有效应答':['no valid response','không có phản hồi hợp lệ'],
    ' 测试失败：':[' test failed: ',' kiểm tra thất bại: '],
    '未知错误':['Unknown error','Lỗi không xác định'],
    '自动（按地区）':['Auto (by region)','Tự động (theo khu vực)'],
    '下载源：':['Download source: ','Nguồn tải xuống: '],
    '（可查看「':[' (see the "',' (xem trang "'],
    '」页）':['" page)','")'],
    '服务器返回 RCODE=':['Server returned RCODE=','Máy chủ trả về RCODE='],
    '导入完成':['Import complete','Đã nhập xong'],
    '内容为空':['Content is empty','Nội dung trống'],
    '导入失败':['Import failed','Nhập thất bại'],
    '保存失败':['Save failed','Lưu thất bại'],
    '已保存（预览模式）':['Saved (preview mode)','Đã lưu (chế độ xem trước)'],
    '已存为预设「':['Saved as preset "','Đã lưu thành cấu hình mẫu "'],
    '已删除（预览模式）':['Deleted (preview mode)','Đã xóa (chế độ xem trước)'],
    '已删除「':['Deleted "','Đã xóa "'],
    '删除失败':['Delete failed','Xóa thất bại'],
    '已选择文件，读取中…':['File selected; reading…','Đã chọn tệp; đang đọc…'],
    '未识别到有效条目':['No valid entries found','Không tìm thấy mục hợp lệ'],
    '新增 ':['Added ','Đã thêm '],
    ' 条':[' entries',' mục'],
    '，合并 ':['; merged ','; đã gộp '],
    '，忽略 ':['; ignored ','; đã bỏ qua '],
    '，例如：':[', e.g. ', ', ví dụ: '],
    'Target URL 无效':['Invalid Target URL','URL Target không hợp lệ'],
    'Proxy URL 无效':['Invalid Proxy URL','URL Proxy không hợp lệ'],
    'DNS 服务器地址':['DNS server address','địa chỉ máy chủ DNS'],
    '预览模式':['Preview mode','Chế độ xem trước'],
    '运行失败':['Runtime failure','Lỗi hoạt động'],
    '应用':['Use','Dùng'],
    '删除':['Delete','Xóa'],
    '在上方通道卡片点「＋ 存为预设」，或导入 txt 文件':['Tap “＋ Save preset” on a channel card above, or import a TXT file','Chạm “＋ Lưu cấu hình mẫu” trên thẻ kênh bên trên hoặc nhập tệp TXT'],
    '每行一条：':['One entry per line: ','Mỗi dòng một mục: '],
    '地址 空格 名字 空格 分类':['address space name space type','địa chỉ dấu cách tên dấu cách loại'],
    '例：':['Example: ','Ví dụ: '],
    '分类写在行末，dns / doh / dot 均可，':['Put dns / doh / dot at the end of each line; ','Đặt dns / doh / dot ở cuối dòng; '],
    '不区分大小写':['case-insensitive','không phân biệt chữ hoa/thường'],
    'Language / Ngôn ngữ / 语言':['Language / Ngôn ngữ / 语言','Language / Ngôn ngữ / 语言'],
    '收到启动指令':['Start command received','Đã nhận lệnh khởi động'],
    '服务被系统终止后自动恢复（第 ':['Service restarted by the system (attempt ','Dịch vụ được hệ thống khởi động lại (lần thử '],
    ' 次）':[')',' )'],
    '前台服务已就绪':['Foreground service is ready','Dịch vụ nền trước đã sẵn sàng'],
    'VPN 接口已建立，开始接管 DNS（':['VPN interface established; handling DNS (','Đã thiết lập giao diện VPN; bắt đầu xử lý DNS ('],
    ' → ':[' → ',' → '],
    '读隧道失败：':['Tunnel read failed: ','Đọc đường hầm thất bại: '],
    '（自动重试中）':[' (retrying automatically)',' (đang tự thử lại)'],
    '读隧道连续失败（已重试 ':['Tunnel read failed repeatedly (attempted ','Đọc đường hầm thất bại liên tiếp (đã thử '],
    ' 次）：':[' times): ',' lần): '],
    '前台服务启动失败：':['Foreground service failed to start: ','Dịch vụ nền trước khởi động thất bại: '],
    '建立 VPN 接口异常：':['VPN interface error: ','Lỗi giao diện VPN: '],
    '建立 VPN 接口失败：授权可能已被撤销，或设备上已有其他 VPN 正在运行':['Could not establish VPN interface: permission may have been revoked or another VPN may be active','Không thể thiết lập giao diện VPN: quyền có thể đã bị thu hồi hoặc VPN khác đang hoạt động'],
    'VPN 接口已建立，开始接管 DNS':['VPN interface established; handling DNS','Đã thiết lập giao diện VPN; bắt đầu xử lý DNS'],
    '读隧道失败':['Tunnel read failed','Đọc đường hầm thất bại'],
    '隧道读循环退出：':['Tunnel read loop exited: ','Vòng đọc đường hầm đã thoát: '],
    '隧道写入失败：':['Tunnel write failed: ','Ghi đường hầm thất bại: '],
    '读隧道连续失败':['Repeated tunnel read failures','Đọc đường hầm thất bại liên tiếp'],
    '系统撤销了 VPN：可能有其他 VPN 接管，或授权被系统/用户收回':['VPN was revoked by the system; another VPN may have taken over or permission was withdrawn','Hệ thống đã thu hồi VPN; VPN khác có thể đã tiếp quản hoặc quyền đã bị thu hồi'],
    '未获得 VPN 授权':['VPN permission was not granted','Chưa được cấp quyền VPN'],
    '无法启动前台服务：':['Could not start foreground service: ','Không thể khởi động dịch vụ nền trước: '],
    '没有取得有效测量样本':['No valid measurement samples','Không có mẫu đo hợp lệ'],
    '加密查询失败：':['Encrypted query failed: ','Truy vấn mã hóa thất bại: '],
    '加密后的消息为空':['Encrypted message is empty','Thông điệp đã mã hóa bị trống'],
    '连接 Proxy 失败：':['Could not connect to Proxy: ','Không thể kết nối Proxy: '],
    '解密响应失败：':['Could not decrypt response: ','Không thể giải mã phản hồi: '],
    '解密后的 DNS 报文无效':['Decrypted DNS message is invalid','Thông điệp DNS đã giải mã không hợp lệ'],
    'Target URL 无效（必须是 https:// 开头）':['Invalid Target URL (must start with https://)','URL Target không hợp lệ (phải bắt đầu bằng https://)'],
    '获取 Target 配置失败：':['Could not fetch Target configuration: ','Không thể tải cấu hình Target: '],
    '解析 Target 配置失败：':['Could not parse Target configuration: ','Không thể phân tích cấu hình Target: '],
    'Target 配置为空':['Target configuration is empty','Cấu hình Target trống'],
    'Target 拒绝了密钥：':['Target rejected the key: ','Target đã từ chối khóa: '],
    '已尝试 Target 公布的全部 ':['All published Target keys were tried (','Đã thử tất cả khóa Target đã công bố ('],
    ' 个密钥并刷新配置，仍被拒绝）':[' keys and refreshed the configuration, but the request was still rejected)',' khóa và làm mới cấu hình nhưng yêu cầu vẫn bị từ chối)'],
    'Proxy 返回空响应（可能是 Target 拒绝了密钥）':['Proxy returned an empty response (the Target may have rejected the key)','Proxy trả về phản hồi trống (Target có thể đã từ chối khóa)'],
    'Proxy 返回 ':['Proxy returned ','Proxy trả về '],
    '未知通道':['Unknown channel','Kênh không xác định'],
    'bootstrap 解析失败：':['Bootstrap resolution failed: ','Phân giải bootstrap thất bại: '],
    '配置校验失败':['Configuration validation failed','Xác thực cấu hình thất bại'],
    '预设内容无效':['Invalid preset data','Dữ liệu cấu hình mẫu không hợp lệ'],
    '保存失败：':['Save failed: ','Lưu thất bại: '],
    '导入失败：':['Import failed: ','Nhập thất bại: '],
    '启动失败：':['Start failed: ','Khởi động thất bại: '],
    '建立 VPN 接口失败':['Could not establish VPN interface','Không thể thiết lập giao diện VPN'],
    'DNSSwitch 通过系统 VPN 接口接管 DNS 查询：所有 DNS 请求会进入应用，按你配置的通道（传统 DNS / DoH / DoT）解析后再返回。':['DNSSwitch uses the system VPN interface to handle DNS queries. DNS requests enter the app, are resolved through your configured channels (traditional DNS / DoH / DoT), and are returned.','DNSSwitch dùng giao diện VPN của hệ thống để xử lý truy vấn DNS. Truy vấn DNS đi vào ứng dụng, được phân giải qua các kênh bạn cấu hình (DNS truyền thống / DoH / DoT), rồi được trả về.'],
    '本应用':['This app','Ứng dụng này'],
    '不会':['does not','không'],
    '转发你的其他网络流量，':['forward your other network traffic, ','chuyển tiếp lưu lượng mạng khác của bạn, '],
    '收集任何 DNS 数据，':['collect any DNS data, ','thu thập dữ liệu DNS nào, '],
    '不含任何广告':['contains no ads','không có quảng cáo'],
    '。被其他设备信任的本地网络（如公司内网）解析可能受影响，可随时在系统设置中断开。':['. DNS resolution on trusted local networks (such as a company intranet) may be affected. You can disconnect at any time in system settings.','. Việc phân giải DNS trên mạng cục bộ đáng tin cậy (như mạng nội bộ công ty) có thể bị ảnh hưởng. Bạn có thể ngắt kết nối bất cứ lúc nào trong cài đặt hệ thống.'],
    '把常用的 DNS / DoH / DoT / ODoH 服务器存成预设，随时一键切换。也可从 txt 文件批量导入。':['Save frequently used DNS / DoH / DoT / ODoH servers as presets for one-tap switching, or import them from a TXT file.','Lưu máy chủ DNS / DoH / DoT / ODoH thường dùng thành cấu hình mẫu để chuyển nhanh, hoặc nhập hàng loạt từ tệp TXT.'],
    '；同分类同名字的 IPv4 与 IPv6 会自动合并成一条。':['; IPv4 and IPv6 entries with the same type and name are merged automatically.','; các mục IPv4 và IPv6 cùng loại và tên sẽ tự động được gộp thành một.'],
    '预设':['Preset','Cấu hình mẫu'],
  };
  /* Reverse lookup is precomputed once; never scan the full dictionary per text node. */
  var reverseTranslations = Object.create(null);
  Object.keys(translations).forEach(function (key) {
    reverseTranslations[key] = key;
    translations[key].forEach(function (value) {
      if (value && !reverseTranslations[value]) reverseTranslations[value] = key;
    });
  });

  var translationAliases = [];
  Object.keys(translations).forEach(function (key) {
    [key].concat(translations[key]).forEach(function (value) {
      if (value) translationAliases.push({ value: value, key: key });
    });
  });
  translationAliases.sort(function (a, b) { return b.value.length - a.value.length; });
  var translationMatcher = new RegExp(translationAliases.map(function (entry) {
    return entry.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('|'), 'g');

  function translateText(text, target) {
    var trimmed = text.trim();
    if (!trimmed) return text;
    var key = reverseTranslations[trimmed];
    if (key) {
      var exact = target === 'zh' ? key : translations[key][target === 'en' ? 0 : 1];
      if (exact !== undefined) return text.replace(trimmed, exact);
    }
    return text.replace(translationMatcher, function (match) {
      var alias = reverseTranslations[match];
      return target === 'zh' ? alias : translations[alias][target === 'en' ? 0 : 1];
    });
  }

  function localizeNode(node) {
    if (isNoTranslate(node)) return;
    if (node.nodeType === Node.TEXT_NODE) {
      var localized = translateText(node.nodeValue, language);
      if (localized !== node.nodeValue) node.nodeValue = localized;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (/^(SCRIPT|STYLE|CODE|TEXTAREA)$/i.test(node.tagName)) return;
    ['placeholder', 'aria-label', 'title'].forEach(function (attr) {
      if (!node.hasAttribute(attr)) return;
      var localized = translateText(node.getAttribute(attr), language);
      if (localized !== node.getAttribute(attr)) node.setAttribute(attr, localized);
    });
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    var textNode;
    while ((textNode = walker.nextNode())) localizeNode(textNode);
  }

  function isNoTranslate(node) {
    var element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    while (element) {
      if (element.hasAttribute('data-no-translate')) return true;
      element = element.parentElement;
    }
    return false;
  }

  function applyLanguage(target) {
    language = target;
    document.documentElement.lang = target === 'zh' ? 'zh-CN' : target === 'en' ? 'en' : 'vi';
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (isNoTranslate(node)) continue;
      if (node.parentElement && /^(SCRIPT|STYLE|CODE|TEXTAREA)$/i.test(node.parentElement.tagName)) continue;
      var translated = translateText(node.nodeValue, target);
      if (translated !== node.nodeValue) node.nodeValue = translated;
    }
    $$('input[placeholder],textarea[placeholder],button[aria-label],input[aria-label]').forEach(function (el) {
      ['placeholder','aria-label'].forEach(function (a) {
        if (el.hasAttribute(a)) {
          var translated = translateText(el.getAttribute(a), target);
          if (translated !== el.getAttribute(a)) el.setAttribute(a, translated);
        }
      });
    });
    var toggle = $('lang-toggle');
    if (toggle) {
      toggle.textContent = target === 'zh' ? 'English' : target === 'en' ? 'Tiếng Việt' : '中文';
      toggle.title = 'Language / Ngôn ngữ / 语言';
    }
    if (window.NativeBridge && window.NativeBridge.setLanguage) {
      window.NativeBridge.setLanguage(target);
    }
  }

  function initLanguage() {
    var saved = '';
    try { saved = localStorage.getItem('dnsswitch-language') || ''; } catch (e) {}
    applyLanguage(LANGS.indexOf(saved) >= 0 ? saved : 'zh');
    if (window.MutationObserver) {
      new MutationObserver(function (records) {
        records.forEach(function (record) {
          if (record.type === 'characterData') localizeNode(record.target);
          record.addedNodes && Array.prototype.forEach.call(record.addedNodes, localizeNode);
        });
      }).observe(document.body, { childList: true, characterData: true, subtree: true });
    }
    var toggle = $('lang-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var next = LANGS[(LANGS.indexOf(language) + 1) % LANGS.length];
      applyLanguage(next);
      try { localStorage.setItem('dnsswitch-language', next); } catch (e) {}
      var status = preview ? MOCK.status : callJson('getStatus');
      if (status) renderStatus(status);
    });
  }

  /* ---------------- 工具 ---------------- */
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastTimer = null;
  function toast(msg, protectedValues) {
    var el = $('toast');
    msg = String(msg);
    var protectedParts = [];
    (protectedValues || []).forEach(function (value, index) {
      if (!value) return;
      value = String(value);
      var marker = '\uE000' + index + '\uE001';
      msg = msg.split(value).join(marker);
      protectedParts.push([marker, value]);
    });
    msg = translateText(msg, language);
    protectedParts.forEach(function (part) {
      msg = msg.split(part[0]).join(part[1]);
    });
    el.setAttribute('data-no-translate', '');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function fmtTime(ms) {
    var d = new Date(ms);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function fmtUptime(sec) {
    if (!sec || sec <= 0) return translateText('未运行', language);
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    if (language === 'en') {
      if (h > 0) return 'Running for ' + h + ' h ' + m + ' m';
      if (m > 0) return 'Running for ' + m + ' m ' + s + ' s';
      return 'Running for ' + s + ' s';
    }
    if (language === 'vi') {
      if (h > 0) return 'Đã chạy ' + h + ' giờ ' + m + ' phút';
      if (m > 0) return 'Đã chạy ' + m + ' phút ' + s + ' giây';
      return 'Đã chạy ' + s + ' giây';
    }
    if (h > 0) return '已运行 ' + h + ' 小时 ' + m + ' 分';
    if (m > 0) return '已运行 ' + m + ' 分 ' + s + ' 秒';
    return '已运行 ' + s + ' 秒';
  }

  /* ---------------- 原生桥封装（含浏览器预览降级） ---------------- */
  var hasNative = !!(window.NativeBridge && window.NativeBridge.getConfig);
  var preview = !hasNative;

  var MOCK = {
    config: {
      traditional: { enabled: true, server: '223.5.5.5', serverV6: '', port: 53, tcp: false },
      doh: { enabled: true, url: 'https://dns.alidns.com/dns-query' },
      dot: { enabled: false, server: 'dns.alidns.com', serverV6: '', port: 853 },
      odoh: { enabled: false, targetUrl: 'https://odoh.cloudflare-dns.com/', proxyUrl: 'https://odoh1.surfdomeinen.nl/proxy', proxyIps: [] },
      strategy: 'smart_failover'
    },
    status: {
      running: false, strategy: 'smart_failover', strategyLabel: '智能分流（故障转移）',
      totalQueries: 0, vpnStartedAt: 0, uptimeSec: 0,
      channels: [
        { type: 'traditional', label: '传统', enabled: true, queries: 0, failures: 0, avgMs: 0 },
        { type: 'doh', label: 'DoH', enabled: true, queries: 0, failures: 0, avgMs: 0 },
        { type: 'dot', label: 'DoT', enabled: false, queries: 0, failures: 0, avgMs: 0 },
        { type: 'odoh', label: 'ODoH', enabled: false, queries: 0, failures: 0, avgMs: 0 }
      ],
      activeServers: ['223.5.5.5:53 (UDP)', 'https://dns.alidns.com/dns-query']
    },
    logs: [],
    presets: []
  };

  function call(name) {
    if (preview) return null;
    try {
      var fn = window.NativeBridge[name];
      if (typeof fn !== 'function') return null;
      var args = Array.prototype.slice.call(arguments, 1);
      return fn.apply(window.NativeBridge, args);
    } catch (e) {
      return null;
    }
  }

  function callJson(name) {
    var raw = call.apply(null, arguments);
    if (raw === null || raw === undefined || raw === '') return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  /* ---------------- 启动页 & 预览提示 ---------------- */
  function initSplash() {
    setTimeout(function () {
      var s = $('splash');
      s.classList.add('fade');
      setTimeout(function () { s.classList.add('hidden'); }, 350);
      $('app').classList.remove('hidden');
    }, 2000);
  }

  function initPreview() {
    if (!preview) return;
    $('preview-banner').classList.remove('hidden');
    /* 浏览器预览时同样跟随系统深浅偏好，便于查看深色样式 */
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var apply = function () { document.documentElement.classList.toggle('dark', mq.matches); };
    apply();
    if (mq.addEventListener) mq.addEventListener('change', apply);
  }

  /* ---------------- 底部导航 ---------------- */
  function initNav() {
    var pages = { config: $('page-config'), log: $('page-log'), about: $('page-about') };
    $$('.bottom-nav button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var page = btn.getAttribute('data-page');
        $$('.bottom-nav button').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        Object.keys(pages).forEach(function (k) {
          pages[k].classList.toggle('hidden', k !== page);
        });
        if (page === 'log') refreshLogs();
      });
    });
  }

  /* ---------------- 配置表单 ---------------- */
  var saveTimer = null;
  var cfg = null;

  function formToConfig() {
    return {
      traditional: {
        enabled: $('trad-enabled').checked,
        server: $('trad-server').value.trim(),
        serverV6: $('trad-server-v6').value.trim(),
        port: parseInt($('trad-port').value, 10) || 53,
        tcp: currentProto() === 'tcp'
      },
      doh: {
        enabled: $('doh-enabled').checked,
        url: $('doh-url').value.trim()
      },
      dot: {
        enabled: $('dot-enabled').checked,
        server: $('dot-server').value.trim(),
        serverV6: $('dot-server-v6').value.trim(),
        port: parseInt($('dot-port').value, 10) || 853
      },
      odoh: { enabled: $('odoh-enabled').checked, targetUrl: $('odoh-target').value.trim(), proxyUrl: $('odoh-proxy').value.trim(), proxyIps: $('odoh-proxy-ips').value.trim() },
      strategy: currentStrategy()
    };
  }

  function currentProto() {
    var btn = $('#trad-proto button.active');
    return btn ? btn.getAttribute('data-proto') : 'udp';
  }

  function currentStrategy() {
    var sel = $('#strategy-list .radio-card.selected');
    return sel ? sel.getAttribute('data-strategy') : 'smart_failover';
  }

  function loadConfigToForm(c) {
    cfg = c;
    $('trad-enabled').checked = !!c.traditional.enabled;
    $('trad-server').value = c.traditional.server || '';
    $('trad-server-v6').value = c.traditional.serverV6 || '';
    $('trad-port').value = c.traditional.port || 53;
    setProto(c.traditional.tcp ? 'tcp' : 'udp');
    $('doh-enabled').checked = !!c.doh.enabled;
    $('doh-url').value = c.doh.url || '';
    $('dot-enabled').checked = !!c.dot.enabled;
    $('dot-server').value = c.dot.server || '';
    $('dot-server-v6').value = c.dot.serverV6 || '';
    $('dot-port').value = c.dot.port || 853;
    $('odoh-enabled').checked = !!(c.odoh && c.odoh.enabled);
    $('odoh-target').value = (c.odoh && c.odoh.targetUrl) || '';
    $('odoh-proxy').value = (c.odoh && c.odoh.proxyUrl) || '';
    $('odoh-proxy-ips').value = ((c.odoh && c.odoh.proxyIps) || []).join(', ');
    setStrategy(c.strategy || 'smart_failover');
    syncBodies();
    syncStrategyAvailability();
  }

  function setProto(p) {
    $$('#trad-proto button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-proto') === p);
    });
  }

  function setStrategy(id) {
    $$('#strategy-list .radio-card').forEach(function (card) {
      card.classList.toggle('selected', card.getAttribute('data-strategy') === id);
    });
  }

  /** 开关关闭时收起对应表单区 */
  function syncBodies() {
    $('trad-body').classList.toggle('hidden', !$('trad-enabled').checked);
    $('doh-body').classList.toggle('hidden', !$('doh-enabled').checked);
    $('dot-body').classList.toggle('hidden', !$('dot-enabled').checked);
    $('odoh-body').classList.toggle('hidden', !$('odoh-enabled').checked);
    syncOdohHint();
  }

  /** 双跳 / 直连提示：Proxy 为空，或 Proxy 就是 Target 自己，都等于直连 */
  function syncOdohHint() {
    var proxy = $('odoh-proxy').value.trim();
    var target = $('odoh-target').value.trim();
    var direct = !proxy || (target && sameEndpoint(proxy, target));
    $('odoh-mode-hint').textContent = translateText(direct
      ? '直连模式：未填 Proxy，Target 能同时看到你的 IP 和查询（失去 ODoH 的隐私分离）。'
      : '双跳模式：Proxy 看得到你的 IP 但看不到查询内容，Target 看得到查询内容但看不到你的 IP。', language);
  }

  function sameEndpoint(a, b) {
    function norm(u) {
      var m = /^https:\/\/([^/?#]+)([^?#]*)/i.exec(u || '');
      if (!m) return '';
      var path = (m[2] === '' || m[2] === '/') ? '/dns-query' : m[2];
      return m[1].toLowerCase() + path;
    }
    return norm(a) !== '' && norm(a) === norm(b);
  }

  /** 通道未启用时，对应「单通道策略」置灰不可选 */
  function syncStrategyAvailability() {
    var tradOn = $('trad-enabled').checked;
    var dohOn = $('doh-enabled').checked;
    var dotOn = $('dot-enabled').checked;
    var odohOn = $('odoh-enabled').checked;
    var map = { all_traditional: tradOn, all_doh: dohOn, all_dot: dotOn, all_odoh: odohOn };
    $$('#strategy-list .radio-card').forEach(function (card) {
      var id = card.getAttribute('data-strategy');
      if (map[id] === undefined) return; /* smart / parallel 不受影响 */
      card.classList.toggle('disabled', !map[id]);
    });
    var cur = currentStrategy();
    if (map[cur] === false) setStrategy('smart_failover');
  }

  /** 同步开关/策略联动 + 输入防抖自动保存。
   * 允许用户先清空旧地址再输入新地址：必填字段暂时为空时不保存，
   * 避免校验失败后把表单重载成旧值。
   */
  function scheduleSave() {
    syncBodies();
    syncStrategyAvailability();
    clearTimeout(saveTimer);
    var dohEmpty = $('doh-enabled').checked && !$('doh-url').value.trim();
    var dotEmpty = $('dot-enabled').checked && !$('dot-server').value.trim();
    var odohEmpty = $('odoh-enabled').checked && !$('odoh-target').value.trim() && !$('odoh-proxy').value.trim();
    if (dohEmpty || dotEmpty || odohEmpty) return;
    saveTimer = setTimeout(commitConfig, 400);
  }

  function commitConfig() {
    var json = JSON.stringify(formToConfig());
    if (preview) { toast('预览模式：配置不会保存'); return; }
    var r = call('saveConfig', json);
    if (r !== 'ok') {
      // Keep the user's edited values visible; reloading here restores the old URL
      // and makes it impossible to replace a URL by clearing it first.
      toast(r ? String(r).replace(/^error:/, '保存失败：') : '保存失败');
    }
  }

  function refreshConfigFromNative() {
    var c = callJson('getConfig');
    if (c) loadConfigToForm(c);
  }

  function initConfigForm() {
    ['trad-enabled', 'doh-enabled', 'dot-enabled', 'odoh-enabled'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        syncBodies();
        syncStrategyAvailability();
        clearTimeout(saveTimer);
        commitConfig();
      });
    });
    ['trad-server', 'trad-server-v6', 'trad-port', 'doh-url', 'dot-server', 'dot-server-v6',
      'dot-port', 'odoh-target', 'odoh-proxy', 'odoh-proxy-ips'].forEach(function (id) {
      $(id).addEventListener('input', scheduleSave);
      $(id).addEventListener('change', scheduleSave);
    });
    $$('#trad-proto button').forEach(function (b) {
      b.addEventListener('click', function () {
        setProto(b.getAttribute('data-proto'));
        commitConfig();
      });
    });
    $$('#strategy-list .radio-card').forEach(function (card) {
      card.addEventListener('click', function () {
        if (card.classList.contains('disabled')) {
          toast('请先启用对应通道');
          return;
        }
        setStrategy(card.getAttribute('data-strategy'));
        commitConfig();
      });
    });
    /* 内置快捷 chips：一行配置表代替三段重复绑定 */
    var BUILTIN_CHIPS = {
      'trad-presets': { attr: 'data-preset', target: 'trad-server' },
      'doh-presets': { attr: 'data-doh', target: 'doh-url' },
      'dot-presets': { attr: 'data-dot', target: 'dot-server' }
    };
    Object.keys(BUILTIN_CHIPS).forEach(function (box) {
      var m = BUILTIN_CHIPS[box];
      $$('#' + box + ' .chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var v = chip.getAttribute(m.attr);
          $(m.target).value = v;
          commitConfig();
          toast('已填入 ' + v, [v]);
        });
      });
    });
    /* ODoH 内置 Target：只替换 Target，Proxy 保持不变（targethost/targetpath 由原生按 Target 重建） */
    $$('#odoh-presets .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var v = chip.getAttribute('data-odoh-target');
        $('odoh-target').value = v;
        syncOdohHint();
        commitConfig();
        toast('已填入 ' + v, [v]);
      });
    });
    /* 自定义预设：存为预设 / 打开管理 */
    $$('[data-save-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        saveAsPreset(btn.getAttribute('data-save-preset'));
      });
    });
    $$('[data-manage-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPresetModal(btn.getAttribute('data-manage-preset'));
      });
    });
    $('btn-battery').addEventListener('click', function () {
      if (preview) { toast('预览模式不可用'); return; }
      call('openBatterySettings');
    });
  }

  /* ---------------- 自定义预设 ---------------- */
  var presets = [];
  var presetFilter = 'all';
  var pendingPreset = null;

  var TYPE_LABEL = { dns: '传统 DNS', doh: 'DoH', dot: 'DoT', odoh: 'ODoH' };
  var CHANNEL_TYPE = { traditional: 'dns', doh: 'doh', dot: 'dot', odoh: 'odoh' };
  var CUSTOM_BOX = { dns: 'trad-custom', doh: 'doh-custom', dot: 'dot-custom', odoh: 'odoh-custom' };

  function loadPresets() {
    var arr = preview ? MOCK.presets : callJson('getPresets');
    presets = arr || [];
    renderCustomChips();
    renderPresetList();
  }

  /** 各通道卡片下方的自定义预设快捷 chips */
  function renderCustomChips() {
    Object.keys(CUSTOM_BOX).forEach(function (t) {
      var box = $(CUSTOM_BOX[t]);
      if (!box) return;
      var list = presets.filter(function (p) { return p.type === t; });
      box.innerHTML = '';
      if (!list.length) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      list.forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip custom';
        b.setAttribute('data-no-translate', '');
        b.textContent = p.name;
        b.title = presetSummary(p);
        b.addEventListener('click', function () { applyPreset(p); });
        box.appendChild(b);
      });
    });
  }

  function presetSummary(p) {
    if (!p) return '';
    if (p.type === 'dns') return [p.v4, p.v6].filter(Boolean).join('  /  ');
    if (p.type === 'dot') return [p.host, p.v6].filter(Boolean).join('  /  ');
    if (p.type === 'odoh') return [p.url, p.proxy ? ('via ' + p.proxy) : 'direct'].join('  ');
    return p.url || '';
  }

  /** 把预设填入对应通道表单并立即保存 */
  function applyPreset(p) {
    /* 应用预设 = 用预设覆盖该通道的地址字段（预设未提供的字段清空，避免残留旧值） */
    if (p.type === 'dns') {
      $('trad-enabled').checked = true;
      $('trad-server').value = p.v4 || '';
      $('trad-server-v6').value = p.v6 || '';
    } else if (p.type === 'doh') {
      $('doh-enabled').checked = true;
      $('doh-url').value = p.url || '';
    } else if (p.type === 'odoh') {
      $('odoh-enabled').checked = true;
      $('odoh-target').value = p.url || '';
      $('odoh-proxy').value = p.proxy || '';
      $('odoh-proxy-ips').value = p.proxyIps || '';
    } else {
      $('dot-enabled').checked = true;
      $('dot-server').value = p.host || '';
      $('dot-server-v6').value = p.v6 || '';
    }
    syncBodies();
    syncStrategyAvailability();
    commitConfig();
    toast('已应用预设「' + p.name + '」', [p.name]);
  }

  function shortHost(url) {
    var m = /^[a-z]+:\/\/([^/:]+)/i.exec(url || '');
    return m ? m[1] : (url || '');
  }

  /** 「＋存为预设」：从当前表单取值 → 命名弹窗 → 保存 */
  function saveAsPreset(channel) {
    var t = CHANNEL_TYPE[channel] || 'dns';
    var p = { type: t, v4: '', v6: '', host: '', url: '', proxy: '', proxyIps: '' };
    if (t === 'dns') {
      p.v4 = $('trad-server').value.trim();
      p.v6 = $('trad-server-v6').value.trim();
      if (!p.v4 && !p.v6) { toast('请先填写 DNS 服务器地址'); return; }
      p.name = p.v4 || p.v6;
    } else if (t === 'doh') {
      p.url = $('doh-url').value.trim();
      if (!p.url) { toast('请先填写 DoH URL'); return; }
      p.name = shortHost(p.url);
    } else if (t === 'odoh') {
      p.url = $('odoh-target').value.trim();
      p.proxy = $('odoh-proxy').value.trim();
      p.proxyIps = $('odoh-proxy-ips').value.trim();
      if (!p.url) { toast('ODoH 需要 Target URL'); return; }
      p.name = shortHost(p.url);
    } else {
      p.host = $('dot-server').value.trim();
      p.v6 = $('dot-server-v6').value.trim();
      if (!p.host) { toast('请先填写 DoT 服务器'); return; }
      p.name = p.host;
    }
    pendingPreset = p;
    $('preset-name-input').value = p.name;
    $('modal-name').classList.remove('hidden');
  }

  function doAddPreset(p) {
    if (preview) {
      MOCK.presets = MOCK.presets.filter(function (x) {
        return !(x.type === p.type && x.name === p.name);
      });
      MOCK.presets.push(p);
      loadPresets();
      toast('已保存（预览模式）');
      return;
    }
    var r = callJson('addPreset', JSON.stringify(p));
    if (!r || r.ok === false) { toast((r && r.message) || '保存失败'); return; }
    toast(r.message || ('已存为预设「' + p.name + '」'), [p.name]);
    loadPresets();
  }

  function openPresetModal(filter) {
    presetFilter = filter || 'all';
    $$('#preset-filter button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-filter') === presetFilter);
    });
    $('preset-text').value = '';
    loadPresets();
    $('modal-presets').classList.remove('hidden');
  }

  function closePresetModal() { $('modal-presets').classList.add('hidden'); }

  function renderPresetList() {
    var box = $('preset-list');
    if (!box) return;
    var list = presetFilter === 'all'
      ? presets
      : presets.filter(function (p) { return p.type === presetFilter; });
    $('preset-empty').classList.toggle('hidden', list.length > 0);
    box.innerHTML = '';
    list.forEach(function (p) {
      var row = document.createElement('div');
      row.className = 'preset-row';
      var main = document.createElement('div');
      main.className = 'pr-main';
      main.innerHTML = '<div class="pr-name"><span data-no-translate>' + escapeHtml(p.name) + '</span>' +
        ' <span class="pr-type">' + (TYPE_LABEL[p.type] || p.type) + '</span></div>' +
        '<div class="pr-sub" data-no-translate>' + escapeHtml(presetSummary(p)) + '</div>';
      row.appendChild(main);
      var use = document.createElement('button');
      use.type = 'button';
      use.className = 'pr-use';
      use.textContent = '应用';
      use.addEventListener('click', function () { applyPreset(p); closePresetModal(); });
      row.appendChild(use);
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'pr-del';
      del.textContent = '删除';
      del.addEventListener('click', function () {
        if (preview) {
          MOCK.presets = MOCK.presets.filter(function (x) { return x.id !== p.id; });
          loadPresets();
          toast('已删除（预览模式）');
          return;
        }
        if (call('deletePreset', p.id) === 'ok') {
          loadPresets();
          toast('已删除「' + p.name + '」', [p.name]);
        } else {
          toast('删除失败');
        }
      });
      row.appendChild(del);
      box.appendChild(row);
    });
  }

  /** 导入文本（txt 文件内容或粘贴内容） */
  function importPresetText(text) {
    if (!text || !String(text).trim()) { toast('内容为空'); return; }
    if (preview) { toast('预览模式不支持导入'); return; }
    var r = callJson('importPresetText', String(text));
    if (!r) { toast('导入失败'); return; }
    var msg = r.message || '导入完成';
    if (r.invalid > 0 && r.samples && r.samples.length) msg += '，例如：' + r.samples[0];
    toast(msg, r.samples && r.samples.length ? [r.samples[0]] : []);
    loadPresets();
  }

  /** 原生读取完 txt 后回传（MainActivity.onActivityResult → evaluateJavascript） */
  window.onPresetFileLoaded = function (text) { importPresetText(text); };

  function initPresets() {
    /* 预设管理弹窗：分类切换 */
    $$('#preset-filter button').forEach(function (b) {
      b.addEventListener('click', function () {
        presetFilter = b.getAttribute('data-filter');
        $$('#preset-filter button').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderPresetList();
      });
    });
    $('btn-presets-close').addEventListener('click', closePresetModal);
    $('modal-presets').addEventListener('click', function (e) {
      if (e.target === $('modal-presets')) closePresetModal();
    });

    /* 命名弹窗 */
    $('btn-name-cancel').addEventListener('click', function () {
      $('modal-name').classList.add('hidden');
      pendingPreset = null;
    });
    $('btn-name-ok').addEventListener('click', function () {
      var p = pendingPreset;
      if (!p) return;
      var n = $('preset-name-input').value.trim();
      if (n) p.name = n;
      $('modal-name').classList.add('hidden');
      pendingPreset = null;
      doAddPreset(p);
    });

    /* txt 文件导入：WebView 下由原生读取后回调；浏览器预览用 FileReader */
    $('btn-import-file').addEventListener('click', function () {
      if (preview) { toast('预览模式不支持选择文件，请用下方粘贴导入'); return; }
      $('preset-file').click();
    });
    $('preset-file').addEventListener('change', function () {
      var input = $('preset-file');
      var f = input.files && input.files[0];
      if (!f) return;
      if (preview) {
        var fr = new FileReader();
        fr.onload = function () {
          importPresetText(String(fr.result));
          input.value = '';
        };
        fr.readAsText(f, 'utf-8');
        return;
      }
      toast('已选择文件，读取中…');
      input.value = '';
    });
    $('btn-import-paste').addEventListener('click', function () {
      importPresetText($('preset-text').value);
    });
  }

  /* ---------------- 电源 / VPN 启停 ---------------- */
  function initPower() {
    $('btn-power').addEventListener('click', function () {
      if (preview) { toast('预览模式：请在 Android 应用内启动'); return; }
      if ($('btn-power').classList.contains('running')) {
        call('stopVpn');
        toast('正在停止 DNS 服务…');
        return;
      }
      var r = call('startVpn');
      if (r === 'need_consent') {
        $('modal-guide').classList.remove('hidden');
      } else if (r === 'already_running') {
        toast('服务已在运行');
      } else if (r === 'starting') {
        toast('正在启动…');
      } else {
        toast('启动失败，请重试');
      }
    });
    $('btn-guide-ok').addEventListener('click', function () {
      $('modal-guide').classList.add('hidden');
      call('requestVpnConsent');
    });
    $('btn-guide-cancel').addEventListener('click', function () {
      $('modal-guide').classList.add('hidden');
    });
  }

  /* ---------------- 状态渲染 ---------------- */
  var lastErrorShown = '';

  function renderStatus(s) {
    var running = !!s.running;
    var err = (!running && s.lastError) ? String(s.lastError) : '';

    var pill = $('status-pill');
    pill.classList.toggle('running', running);
    pill.classList.toggle('error', !!err);
    $('status-text').textContent = running ? '运行中' : (err ? '启动失败' : '已停止');

    var btn = $('btn-power');
    btn.classList.toggle('running', running);
    btn.textContent = running ? '停止 DNS 服务' : '启动 DNS 服务';

    if (running) {
      $('run-status').innerHTML = '服务运行中 · <b>' + escapeHtml(s.strategyLabel || '') + '</b>';
      $('run-meta').innerHTML = (s.activeServers && s.activeServers.length)
        ? (translateText('生效通道：', language) + '<span data-no-translate>' +
          escapeHtml(s.activeServers.join('  |  ')) + '</span>')
        : '';
    } else if (err) {
      $('run-status').innerHTML = '<b style="color:var(--danger)">启动失败</b>';
      $('run-meta').textContent = err + '（可查看「日志」页）';
      if (err !== lastErrorShown) toast('启动失败：' + err);
    } else {
      $('run-status').textContent = '服务已停止';
      $('run-meta').textContent = '';
    }
    lastErrorShown = err;

    $('stat-total').textContent = String(s.totalQueries || 0);
    $('stat-uptime').textContent = running ? fmtUptime(s.uptimeSec) : '未运行';

    var byType = {};
    (s.channels || []).forEach(function (c) { byType[c.type] = c; });
    ['traditional', 'doh', 'dot', 'odoh'].forEach(function (t) {
      var c = byType[t] || { queries: 0, failures: 0, avgMs: 0, enabled: false };
      var card = $('stat-' + (t === 'traditional' ? 'traditional' : t));
      if (!card) return;
      card.classList.toggle('off', !c.enabled);
      var key = t === 'traditional' ? 'trad' : t;
      var qEl = $('stat-' + key + '-queries');
      var subEl = $('stat-' + key + '-sub');
      if (qEl) qEl.textContent = String(c.queries || 0);
      if (subEl) subEl.textContent = '失败 ' + (c.failures || 0) + ' · 均 ' + (c.avgMs || 0) + 'ms';
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  window.onNativeStatus = function (jsonStr) {
    var s = null;
    try { s = JSON.parse(jsonStr); } catch (e) { return; }
    if (s) renderStatus(s);
  };

  window.onNativeEvent = function (name) {
    if (name === 'ui_mode_dark') document.documentElement.classList.add('dark');
    else if (name === 'ui_mode_light') document.documentElement.classList.remove('dark');
    else if (name === 'vpn_started') toast('DNS 服务已启动');
    else if (name === 'vpn_consent_denied') toast('未获得 VPN 授权，服务未启动');
    else if (name === 'vpn_consent_required') $('modal-guide').classList.remove('hidden');
    else if (name === 'vpn_stopped') toast('DNS 服务已停止');
  };

  /* ---------------- 日志 ---------------- */
  function refreshLogs() {
    var arr = preview ? MOCK.logs : callJson('getLogs');
    if (!arr) return;
    $('log-count').textContent = '最近 ' + arr.length + ' 条查询';
    $('log-empty').classList.toggle('hidden', arr.length > 0);
    var html = '';
    /* 最新在前；「系统」条目为诊断信息，整行完整显示不截断 */
    for (var i = arr.length - 1; i >= 0; i--) {
      var e = arr[i];
      var isSys = e.c === '系统';
      html += '<div class="log-row' + (isSys ? ' sys' : '') + '">' +
        '<span class="time">' + fmtTime(e.t) + '</span>' +
        '<span class="domain"' + (isSys ? '' : ' data-no-translate') + '>' + escapeHtml(e.d) + '</span>' +
        '<span class="ch">' + escapeHtml(e.c) + '</span>' +
        '<span class="ms">' + (e.ms || 0) + 'ms</span>' +
        '<span class="ok-dot ' + (e.ok ? 'ok' : 'fail') + '"></span>' +
        '</div>';
    }
    $('log-list').innerHTML = html;
  }

  function initLogs() {
    $('btn-clear-log').addEventListener('click', function () {
      if (preview) { MOCK.logs = []; refreshLogs(); toast('已清空（预览）'); return; }
      call('clearLogs');
      refreshLogs();
      toast('日志已清空');
    });
    setInterval(function () {
      if (!$('page-log').classList.contains('hidden')) refreshLogs();
    }, 1500);
  }

  /* ---------------- 通道测试 ---------------- */
  function initTestButtons() {
    $$('.test-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-test');
        if (preview) { toast('预览模式不可用'); return; }
        btn.disabled = true;
        var old = btn.textContent;
        btn.textContent = '…';
        /* 同步执行可能阻塞 UI 线程片刻，给一帧时间重绘 */
        setTimeout(function () {
          var r = null;
          try { r = JSON.parse(call('testChannel', type)); } catch (e) { r = null; }
          btn.disabled = false;
          btn.textContent = old;
          if (!r) { toast('测试失败：无法调用'); return; }
          var finalMs = (typeof r.medianMs === 'number' && isFinite(r.medianMs))
            ? r.medianMs
            : r.ms;
          var latency = (typeof finalMs === 'number' && isFinite(finalMs))
            ? finalMs.toFixed(1) + 'ms'
            : '—';
          if (r.ok && r.ip) toast(type.toUpperCase() + ' 测试通过：' + r.ip + ' · ' + latency, [r.ip]);
          else if (r.ok) toast(type.toUpperCase() + ' 可达，但' + (r.error || '无有效应答') + ' · ' + latency);
          else toast(type.toUpperCase() + ' 测试失败：' + (r.error || '未知错误') + ' · ' + latency);
        }, 50);
      });
    });
  }

  /* ---------------- 关于页 ---------------- */
  function initAbout() {
    $('about-version').textContent = preview ? 'v1.0.0 (预览)' : 'v' + call('getAppVersion');
    $('btn-privacy').addEventListener('click', function () {
      location.href = 'privacy.html';
    });
  }

  /* ---------------- 检查更新 ---------------- */
  var updateInfo = null;

  function initUpdate() {
    setUpdateSource(preview ? 'auto' : (call('getUpdateSource') || 'auto'));
    $$('#update-source button').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = b.getAttribute('data-source');
        setUpdateSource(s);
        if (preview) { toast('预览模式：下载源不会保存'); return; }
        call('setUpdateSource', s);
        toast('下载源：' + sourceLabel(s));
      });
    });
    $('btn-check-update').addEventListener('click', doCheckUpdate);
    $('btn-upd-later').addEventListener('click', closeUpdateModal);
    $('modal-update').addEventListener('click', function (e) {
      if (e.target === $('modal-update')) closeUpdateModal();
    });
    $('btn-upd-download').addEventListener('click', doDownloadUpdate);
  }

  function setUpdateSource(s) {
    $$('#update-source button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-source') === s);
    });
  }

  function sourceLabel(s) {
    if (s === 'gitee') return 'Gitee';
    if (s === 'github') return 'GitHub';
    return '自动（按地区）';
  }

  function doCheckUpdate() {
    if (preview) { toast('预览模式不支持检查更新'); return; }
    var btn = $('btn-check-update');
    btn.disabled = true;
    btn.textContent = '检查中…';
    call('checkUpdate'); /* 结果经 window.onUpdateResult 异步回传 */
  }

  /** 原生异步检查完成后回调（MainActivity.deliverUpdateResult → evaluateJavascript） */
  window.onUpdateResult = function (jsonStr) {
    var r = null;
    try { r = JSON.parse(jsonStr); } catch (e) { r = null; }
    var btn = $('btn-check-update');
    btn.disabled = false;
    btn.textContent = '检查';
    if (!r) { toast('检查结果解析失败'); return; }
    if (!r.ok) { toast(r.error || '检查更新失败'); return; }
    updateInfo = r;
    if (!r.hasUpdate) { toast('已是最新版本 v' + r.current); return; }
    $('upd-title').textContent = '发现新版本 v' + r.latest;
    $('upd-ver').textContent = '当前 v' + r.current + ' · 下载源：' + sourceLabel(r.source);
    $('upd-notes').textContent = r.notes || '（本次发布未提供更新说明）';
    $('modal-update').classList.remove('hidden');
  };

  function closeUpdateModal() { $('modal-update').classList.add('hidden'); }

  function doDownloadUpdate() {
    if (!updateInfo) { closeUpdateModal(); return; }
    var url = updateInfo.apkUrl;
    closeUpdateModal();
    if (!url) { openExternal(updateInfo.pageUrl); return; }
    if (preview) { toast('预览模式不支持下载'); return; }
    /* Android 10+ 走系统下载器（完成后自动调起安装）；老设备回退浏览器打开 */
    if (call('downloadUpdate', url, updateInfo.apkName || '') === 'downloading') {
      toast('已开始下载，完成后会提示安装');
    } else {
      openExternal(url);
    }
  }

  /** 外链交给系统浏览器（WebViewClient 拦截非 file:// 请求） */
  function openExternal(url) { if (url) location.href = url; }

  /* ---------------- 预览模式模拟 ---------------- */
  function startPreviewSimulation() {
    if (!preview) return;
    setInterval(function () {
      MOCK.status.totalQueries += Math.floor(Math.random() * 3);
      renderStatus(MOCK.status);
    }, 1500);
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    initLanguage();
    initSplash();
    initPreview();
    initNav();
    initConfigForm();
    initPresets();
    initPower();
    initLogs();
    initTestButtons();
    initAbout();
    initUpdate();

    if (preview) {
      loadConfigToForm(MOCK.config);
      renderStatus(MOCK.status);
      startPreviewSimulation();
    } else {
      var c = callJson('getConfig');
      if (c) loadConfigToForm(c);
      var mode = call('getUiMode');
      document.documentElement.classList.toggle('dark', mode === 'dark');
      var s = callJson('getStatus');
      if (s) renderStatus(s);
    }
    loadPresets();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
