# 真空管太阳能热水器卡片

Home Assistant 的一张 Lovelace 卡片，按真空管太阳能热水器来做。显示水温、水位、上水阀和电加热，水温和水位直接画在水箱图上，点任意一项可以打开对应实体的详情。

## 装上去

### 用 HACS（推荐）

1. 打开 HACS → 前端 → 右上角三个点 → 自定义仓库
2. 仓库地址填 `https://github.com/timss45/ha-solar-water-heater-card`，类别选 **Lovelace**
3. 搜索并装上「Solar Water Heater Card」，重启 Home Assistant

### 手动装

1. 下载 `solar-water-heater-card.js`
2. 丢进 HA 配置目录下的 `www/` 文件夹（没有就自己建一个）
3. 设置 → 仪表盘 → 右上角三个点 → 资源 → 添加资源
   - URL：`/local/solar-water-heater-card.js`
   - 资源类型：JavaScript 模块
4. 刷新浏览器（Ctrl + F5）

## 怎么用

进仪表盘编辑模式，添加卡片 → 手动配置，把下面这段贴进去，实体 ID 换成你自己的：

```yaml
type: custom:solar-water-heater-card
title: 太阳能热水器
tank_temp: sensor.tank_temperature
water_level: sensor.water_level
water_fill: switch.water_fill_valve
heater: switch.water_heater
energy_today: sensor.solar_energy_today
```

实体 ID 去「开发者工具 → 状态」里找。字段都是可选的，用不到就删掉，但至少要留一个实体。

## 字段说明

| 字段 | 作用 | 不填会怎样 |
| --- | --- | --- |
| `title` | 卡片标题 | 默认「太阳能热水器」 |
| `tank_temp` | 水温，决定图上水的颜色 | 显示「—」 |
| `water_level` | 水位，0-100 的数字 | 水箱显示空的 |
| `water_fill` | 上水阀开关 | 不显示上水状态 |
| `heater` | 电加热开关 | 不显示加热状态 |
| `energy_today` | 今日集热量 | 不显示这一项 |

开关类实体的 `on`、`open`、`true`、`1`、`running`、`active`、`heating` 都算「开」。

卡片顶部状态：上水开时显示「上水中」，否则加热开时显示「加热中」，都没开就显示「待机」。

## 常见问题

- **卡片显示「自定义元素未找到」**：资源没加进去，或者浏览器缓存了旧页面。按 Ctrl + F5 强刷一次。
- **水温显示「—」**：实体 ID 写错了，或者实体当前状态是 `unavailable` / `unknown`。去开发者工具里核对一下。
- **上水或加热状态不对**：确认这个实体的状态是 `on` / `off`（binary_sensor 和 switch 都行）。
- **水位不对**：水位实体要给 0 到 100 之间的数字，超过会按 100 显示。

## 许可

MIT
