// 字段类型
export type FieldType = 'text' | 'number' | 'select' | 'date';

// 下拉选项
export interface SelectOption {
  label: string;
  value: string | number;
}

// 基础字段配置
export interface BaseField {
  id: string;
  type: FieldType;
  label: string;
  name: string;
  required: boolean;
  placeholder?: string;
  defaultValue: unknown;
  readonly?: boolean;
}

// 文本字段
export interface TextField extends BaseField {
  type: 'text';
  defaultValue: string;
  maxLength?: number;
  minLength?: number;
  pattern?: string;
}

// 数字字段
export interface NumberField extends BaseField {
  type: 'number';
  defaultValue: number;
  min?: number;
  max?: number;
  step?: number;
}

// 下拉字段
export interface SelectField extends BaseField {
  type: 'select';
  defaultValue: string | number;
  options: SelectOption[];
  multiple?: boolean;
}

// 日期字段
export interface DateField extends BaseField {
  type: 'date';
  defaultValue: string;
  minDate?: string;
  maxDate?: string;
}

// 联合类型：所有字段类型
export type FormField = TextField | NumberField | SelectField | DateField;

// 条件运算符
export type ConditionOperator = 
  | 'equal'
  | 'notEqual'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'isEmpty'
  | 'isNotEmpty';

// 逻辑运算符
export type LogicOperator = 'and' | 'or';

// 条件表达式
export interface Condition {
  operator: ConditionOperator;
  field: string;
  value?: unknown;
  refField?: string;
}

// 复合条件
export interface CompositeCondition {
  logic: LogicOperator;
  conditions: (Condition | CompositeCondition)[];
}

// 计算操作符
export type CalculationOperation = 
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'sum'
  | 'average'
  | 'min'
  | 'max';

// 规则类型
export type RuleType = 'visibility' | 'validation' | 'calculation' | 'enabled';

// 基础规则
export interface BaseRule {
  id: string;
  type: RuleType;
  name: string;
  description?: string;
  enabled: boolean;
}

// 显示规则
export interface VisibilityRule extends BaseRule {
  type: 'visibility';
  condition: Condition | CompositeCondition;
  targetField: string;
}

// 校验规则
export interface ValidationRule extends BaseRule {
  type: 'validation';
  condition: Condition | CompositeCondition;
  errorMessage: string;
  targetField?: string;
}

// 计算规则
export interface CalculationRule extends BaseRule {
  type: 'calculation';
  operation: CalculationOperation;
  fields: string[];
  targetField: string;
  defaultValue?: number;
}

// 启用规则
export interface EnabledRule extends BaseRule {
  type: 'enabled';
  condition: Condition | CompositeCondition;
  targetField: string;
}

// 联合类型：所有规则类型
export type Rule = VisibilityRule | ValidationRule | CalculationRule | EnabledRule;

// 表单 Schema
export interface FormSchema {
  formId: string;
  formName: string;
  version?: string;
  description?: string;
  fields: FormField[];
  rules: Rule[];
  createdAt?: string;
  updatedAt?: string;
}

// 校验结果
export interface ValidationResult {
  ruleId: string;
  ruleName: string;
  field?: string;
  isValid: boolean;
  errorMessage?: string;
}

// 计算结果
export interface CalculatedValue {
  field: string;
  value: number;
}

// 规则执行结果
export interface ExecutionResult {
  visibleFields: string[];
  hiddenFields: string[];
  enabledFields: string[];
  disabledFields: string[];
  validationResults: ValidationResult[];
  calculatedValues: CalculatedValue[];
  errors: string[];
  isValid: boolean;
}

// 规则错误类型
export type RuleErrorType = 
  | 'FIELD_NOT_FOUND'
  | 'INVALID_OPERATOR'
  | 'INVALID_VALUE_TYPE'
  | 'REFERENCED_FIELD_NOT_FOUND'
  | 'DIVISION_BY_ZERO'
  | 'INVALID_CALCULATION_FIELDS'
  | 'MISSING_REQUIRED_PROPERTY';

// 规则错误
export interface RuleError {
  ruleId: string;
  ruleName: string;
  errorType: RuleErrorType;
  message: string;
  field?: string;
}

// 表单值类型
export type FormValues = Record<string, unknown>;
