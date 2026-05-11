# 可视化表单规则引擎

基于 React 18 + TypeScript + Vite 开发的可视化表单规则引擎。

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

然后在浏览器中打开显示的地址（通常是 `http://localhost:5173`）。

### 构建生产版本

```bash
npm run build
```

### 类型检查

```bash
npx tsc --noEmit
```

---

## 功能特性

### 三栏布局界面

1. **左侧 - 字段配置区**
   - 支持添加 4 种字段类型：文本、数字、下拉、日期
   - 可配置 label、name、required、placeholder、默认值、min/max、步长等
   - 下拉字段支持自定义选项

2. **中间 - 规则配置区**
   - 支持 4 种规则类型：显示规则、校验规则、计算规则、启用规则
   - 实时显示规则执行状态
   - 配置错误时显示可理解的错误提示

3. **右侧 - 实时表单预览区**
   - 所有规则实时执行
   - 字段根据规则动态显示/隐藏、启用/禁用
   - 计算字段自动更新
   - 提交表单展示完整校验结果

### Schema 导入导出

- **导出 Schema**：将当前配置保存为 JSON 文件
- **导入 Schema**：从 JSON 文件恢复配置

---

## 快速体验

项目内置了一个完整的示例表单，包含以下场景：

| 字段 | 类型 | 说明 |
|------|------|------|
| 姓名 | 文本 | 必填字段 |
| 年龄 | 数字 | 可选字段 |
| 是否有工作经验 | 下拉 | 选项：无经验、1年以内、1-3年、3年以上 |
| 工作单位 | 文本 | 条件显示字段 |
| 开始日期 | 日期 | 用于跨字段校验 |
| 结束日期 | 日期 | 用于跨字段校验 |
| 数量 | 数字 | 用于计算规则 |
| 单价 | 数字 | 用于计算规则 |
| 总价 | 数字 | 只读，自动计算 |

### 内置规则示例

1. **显示规则**：当"是否有工作经验"不等于"no"时，显示"工作单位"字段
2. **校验规则**：结束日期必须晚于开始日期
3. **计算规则**：总价 = 数量 × 单价

---

## Schema 示例

### 完整 Schema 结构

```json
{
  "formId": "demo-form",
  "formName": "示例表单",
  "version": "1.0.0",
  "description": "演示表单规则引擎的各种功能",
  "fields": [...],
  "rules": [...],
  "createdAt": "2026-04-27T00:00:00Z"
}
```

### 字段配置示例

#### 文本字段

```json
{
  "id": "field-1",
  "type": "text",
  "label": "姓名",
  "name": "name",
  "required": true,
  "placeholder": "请输入姓名",
  "defaultValue": "",
  "maxLength": 50,
  "minLength": 2,
  "pattern": "^[\\u4e00-\\u9fa5a-zA-Z]+$"
}
```

#### 数字字段

```json
{
  "id": "field-2",
  "type": "number",
  "label": "年龄",
  "name": "age",
  "required": false,
  "placeholder": "请输入年龄",
  "defaultValue": 0,
  "min": 0,
  "max": 150,
  "step": 1
}
```

#### 下拉字段

```json
{
  "id": "field-3",
  "type": "select",
  "label": "是否有工作经验",
  "name": "hasExperience",
  "required": false,
  "options": [
    { "label": "无经验", "value": "no" },
    { "label": "1年以内", "value": "1" },
    { "label": "1-3年", "value": "3" },
    { "label": "3年以上", "value": "more" }
  ],
  "defaultValue": "no",
  "multiple": false
}
```

#### 日期字段

```json
{
  "id": "field-5",
  "type": "date",
  "label": "开始日期",
  "name": "startDate",
  "required": false,
  "placeholder": "选择开始日期",
  "defaultValue": "",
  "minDate": "2020-01-01",
  "maxDate": "2030-12-31"
}
```

### 规则配置示例

#### 显示规则 (Visibility Rule)

当条件满足时显示目标字段。

```json
{
  "id": "rule-1",
  "type": "visibility",
  "name": "有工作经验时显示工作单位",
  "description": "当\"是否有工作经验\"不等于\"no\"时，显示工作单位字段",
  "enabled": true,
  "condition": {
    "operator": "notEqual",
    "field": "hasExperience",
    "value": "no"
  },
  "targetField": "company"
}
```

#### 校验规则 (Validation Rule)

当条件满足时，校验失败并显示错误信息。

**与固定值比较：**
```json
{
  "id": "rule-2",
  "type": "validation",
  "name": "年龄必须大于18岁",
  "description": "检查年龄是否符合要求",
  "enabled": true,
  "condition": {
    "operator": "lessThan",
    "field": "age",
    "value": 18
  },
  "errorMessage": "年龄必须大于等于18岁",
  "targetField": "age"
}
```

**与其他字段比较（跨字段校验）：**
```json
{
  "id": "rule-3",
  "type": "validation",
  "name": "结束日期必须晚于开始日期",
  "description": "结束日期必须大于开始日期",
  "enabled": true,
  "condition": {
    "operator": "lessThanOrEqual",
    "field": "endDate",
    "refField": "startDate"
  },
  "errorMessage": "结束日期必须晚于开始日期"
}
```

#### 计算规则 (Calculation Rule)

自动计算目标字段的值。

```json
{
  "id": "rule-4",
  "type": "calculation",
  "name": "计算总价",
  "description": "总价 = 数量 × 单价",
  "enabled": true,
  "operation": "multiply",
  "fields": ["quantity", "price"],
  "targetField": "total",
  "defaultValue": 0
}
```

#### 启用规则 (Enabled Rule)

当条件满足时启用目标字段。

```json
{
  "id": "rule-5",
  "type": "enabled",
  "name": "有工作经验时启用工作单位",
  "description": "当\"是否有工作经验\"不等于\"no\"时，启用工作单位字段",
  "enabled": true,
  "condition": {
    "operator": "notEqual",
    "field": "hasExperience",
    "value": "no"
  },
  "targetField": "company"
}
```

### 条件表达式

#### 支持的比较运算符

| 运算符 | 说明 | 适用类型 |
|--------|------|---------|
| `equal` | 等于 | 所有类型 |
| `notEqual` | 不等于 | 所有类型 |
| `greaterThan` | 大于 | 数字、日期 |
| `greaterThanOrEqual` | 大于等于 | 数字、日期 |
| `lessThan` | 小于 | 数字、日期 |
| `lessThanOrEqual` | 小于等于 | 数字、日期 |
| `contains` | 包含 | 字符串 |
| `notContains` | 不包含 | 字符串 |
| `startsWith` | 以...开头 | 字符串 |
| `endsWith` | 以...结尾 | 字符串 |
| `isEmpty` | 为空 | 所有类型 |
| `isNotEmpty` | 不为空 | 所有类型 |

#### 支持的计算操作符

| 操作符 | 说明 | 要求字段数 |
|--------|------|-----------|
| `add` | 加法 | ≥2 |
| `subtract` | 减法 | ≥2 |
| `multiply` | 乘法 | ≥2 |
| `divide` | 除法 | =2 |
| `sum` | 求和 | ≥1 |
| `average` | 平均值 | ≥1 |
| `min` | 最小值 | ≥1 |
| `max` | 最大值 | ≥1 |

---

## 规则执行设计说明

### 核心架构：规则执行器与 UI 完全分离

```
┌─────────────────────────────────────────────────────────────┐
│                        UI 层 (React 组件)                    │
│  ┌─────────────┐  ┌─────────────┐  ┌───────────────────┐  │
│  │FieldConfig  │  │RuleConfig   │  │FormPreview        │  │
│  │Panel        │  │Panel        │  │Panel              │  │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬────────┘  │
│         │                │                     │            │
│         └────────────────┴─────────────────────┘            │
│                          │                                    │
│                          ▼                                    │
│                   ┌───────────────┐                          │
│                   │  App.tsx     │                          │
│                   │  (状态管理)   │                          │
│                   └───────┬───────┘                          │
└───────────────────────────┼─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  规则执行器层 (纯 TypeScript)                │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   RuleExecutor                      │    │
│  │  ┌─────────────────────────────────────────────┐  │    │
│  │  │  1. evaluateCondition() - 条件评估          │  │    │
│  │  │  2. executeVisibilityRules() - 显示规则     │  │    │
│  │  │  3. executeEnabledRules() - 启用规则        │  │    │
│  │  │  4. executeCalculationRules() - 计算规则    │  │    │
│  │  │  5. executeValidationRules() - 校验规则      │  │    │
│  │  │  6. execute() - 主入口（按顺序执行所有规则） │  │    │
│  │  └─────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              辅助函数 (内部使用)                      │    │
│  │  - compareValues() - 比较两个值                     │    │
│  │  - isCompositeCondition() - 类型守卫                 │    │
│  │  - getFieldValue() - 获取字段值                      │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    数据层 (TypeScript 类型)                  │
│  - FormSchema    : 表单 Schema                              │
│  - FormField     : 字段定义 (TextField, NumberField 等)    │
│  - Rule          : 规则定义 (VisibilityRule, ValidationRule,│
│                    CalculationRule, EnabledRule)            │
│  - Condition     : 条件表达式                                │
│  - ExecutionResult: 执行结果                                │
└─────────────────────────────────────────────────────────────┘
```

### 规则执行顺序

规则执行器严格按照以下顺序执行规则：

```
┌─────────────────────────────────────────────────────────────────┐
│                      execute() 主入口                             │
├─────────────────────────────────────────────────────────────────┤
│  第 1 步: executeVisibilityRules()                               │
│           ┌─────────────────────────────────────────────────┐    │
│           │ 遍历所有启用的 visibility 规则                   │    │
│           │ 评估条件 → 决定目标字段显示/隐藏                 │    │
│           │ 更新 visibleFields / hiddenFields 数组            │    │
│           └─────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────┤
│  第 2 步: executeEnabledRules()                                  │
│           ┌─────────────────────────────────────────────────┐    │
│           │ 遍历所有启用的 enabled 规则                      │    │
│           │ 评估条件 → 决定目标字段启用/禁用                 │    │
│           │ 更新 enabledFields / disabledFields 数组          │    │
│           └─────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────┤
│  第 3 步: executeCalculationRules()                             │
│           ┌─────────────────────────────────────────────────┐    │
│           │ 遍历所有启用的 calculation 规则                  │    │
│           │ 获取参与计算的字段值 → 执行计算操作               │    │
│           │ 更新 calculatedValues 数组                        │    │
│           │ ⚠️ 计算结果会更新到表单值中，供后续校验使用        │    │
│           └─────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────┤
│  第 4 步: executeValidationRules()                              │
│           ┌─────────────────────────────────────────────────┐    │
│           │ 遍历所有启用的 validation 规则                   │    │
│           │ 评估条件 → 条件为 true 时校验失败                │    │
│           │ 执行字段必填校验                                  │    │
│           │ 更新 validationResults 数组                       │    │
│           └─────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────┤
│  第 5 步: 生成 ExecutionResult                                  │
│           ┌─────────────────────────────────────────────────┐    │
│           │ 汇总所有规则的执行结果                            │    │
│           │ 计算 isValid (所有校验是否通过)                   │    │
│           │ 收集所有错误信息                                   │    │
│           └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### 条件评估逻辑

#### 简单条件

```typescript
// 与固定值比较
{
  operator: 'greaterThan',
  field: 'age',
  value: 18
}
// 评估: formValues['age'] > 18

// 与其他字段比较
{
  operator: 'lessThanOrEqual',
  field: 'endDate',
  refField: 'startDate'
}
// 评估: formValues['endDate'] <= formValues['startDate']
```

#### 复合条件

```typescript
{
  logic: 'and',  // 或 'or'
  conditions: [
    { operator: 'greaterThan', field: 'age', value: 18 },
    { operator: 'equal', field: 'country', value: 'CN' }
  ]
}
// 评估: (age > 18) && (country === 'CN')
```

#### 值比较类型处理

比较函数 `compareValues()` 会自动处理类型转换：

| 值类型 | 比较行为 |
|--------|---------|
| **日期** | 转换为 `Date` 对象，比较时间戳 |
| **数字** | 数字字符串转换为 `Number` 后比较 |
| **字符串** | 按字符串规则比较（支持 `contains`、`startsWith` 等） |
| **空值** | `null`、`undefined`、`""`、`[]` 视为空 |

### 校验规则的特殊逻辑

**校验规则的条件含义：**

对于 `validation` 类型的规则，条件为 `true` 时表示**校验失败**。

```json
{
  "type": "validation",
  "condition": {
    "operator": "lessThanOrEqual",
    "field": "endDate",
    "refField": "startDate"
  },
  "errorMessage": "结束日期必须晚于开始日期"
}
```

| 实际情况 | 条件结果 | 校验结果 |
|---------|---------|---------|
| endDate > startDate | `false` | ✅ 校验通过 |
| endDate <= startDate | `true` | ❌ 校验失败 |

### 执行结果结构

```typescript
interface ExecutionResult {
  visibleFields: string[];      // 可见字段名列表
  hiddenFields: string[];       // 隐藏字段名列表
  enabledFields: string[];      // 启用字段名列表
  disabledFields: string[];     // 禁用字段名列表
  validationResults: ValidationResult[];  // 校验结果列表
  calculatedValues: CalculatedValue[];    // 计算结果列表
  errors: string[];             // 执行过程中的错误
  isValid: boolean;             // 整体是否通过校验
}
```

### 实时规则执行触发时机

| 触发时机 | 执行内容 |
|---------|---------|
| 页面首次加载 | `useEffect` → `executeRulesWithSchema()` |
| 表单字段值变化 | `handleFieldChange()` → `executeRulesWithSchema()` |
| Schema 配置变化 | `handleSchemaChange()` → `executeRulesWithSchema()` |
| 提交表单 | `handleSubmit()` → `executeRulesWithSchema()` |

---

## 项目目录结构

```
vite-react-app/
├── index.html                 # HTML 入口
├── package.json               # 项目依赖和脚本
├── tsconfig.json              # TypeScript 配置
├── tsconfig.node.json         # Vite 类型配置
├── vite.config.ts             # Vite 配置
├── README.md                  # 本文档
├── examples/
│   └── demo-schema.json       # 示例 Schema（可直接导入）
└── src/
    ├── App.tsx                # 主应用组件
    ├── App.css                # 应用样式
    ├── index.css              # 全局样式
    ├── main.tsx               # 应用入口
    ├── types.ts               # TypeScript 类型定义
    ├── components/
    │   ├── FieldConfigPanel.tsx   # 左侧字段配置区
    │   ├── RuleConfigPanel.tsx    # 中间规则配置区
    │   └── FormPreviewPanel.tsx   # 右侧表单预览区
    └── utils/
        └── ruleExecutor.ts        # 规则执行器（与 UI 分离）
```

---

## 使用说明

### 导入示例 Schema

1. 打开浏览器访问应用
2. 点击顶部的 **"导入 Schema"** 按钮
3. 粘贴 `examples/demo-schema.json` 的内容
4. 点击 **"确认导入"**

或者直接使用项目内置的示例（默认已加载）。

### 导出当前配置

1. 配置好字段和规则后
2. 点击顶部的 **"导出 Schema"** 按钮
3. 浏览器会自动下载 JSON 文件

### 创建新表单

1. 删除现有字段和规则
2. 在左侧字段配置区添加需要的字段
3. 在中间规则配置区添加需要的规则
4. 在右侧预览区实时查看效果

---

## 技术栈

- **React 18** - UI 框架
- **TypeScript 5** - 类型系统
- **Vite 5** - 构建工具
- **CSS** - 原生样式（无额外 UI 框架）

---

## License

MIT
