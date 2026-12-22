# 念诵记录（Cundhi Workbench）

个人念诵计数 PWA。没有账号、没有共修、没有云端同步。

- 所有记录保存在当前设备的浏览器 `localStorage`，不会上传。
- 支持多经咒、每日目标、分笔记录、撤销、最近记录统计。
- 设置里可导出 JSON 备份 / CSV 表格，并可从 JSON 备份恢复。
- 可安装到手机主屏幕，离线也能正常使用。

## 本地预览

```bash
python -m http.server 8766 --bind 127.0.0.1
# 打开 http://127.0.0.1:8766/
```

## 测试

```bash
node --test tests/personal-data.test.cjs
```

> 换设备、清除浏览器数据或卸载浏览器前，请先在应用内「设置 → 数据与备份」导出 JSON 备份。
