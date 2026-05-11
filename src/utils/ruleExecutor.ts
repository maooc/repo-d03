import {
  FormSchema,
  Rule,
  Condition,
  CompositeCondition,
  ValidationResult,
  CalculatedValue,
  ExecutionResult,
  ConditionOperator,
  FormValues,
} from '../types';

// 类型守卫：检查是否是复合条件
function isCompositeCondition(
  condition: Condition | CompositeCondition
): condition is CompositeCondition {
  return 'logic' in condition && 'conditions' in condition;
}

// 比较两个值
function compareValues(
  a: unknown,
  b: unknown,
  operator: ConditionOperator
): boolean {
  // 处理空值情况
  const isEmpty = (val: unknown): boolean => {
    if (val === null || val === undefined) return true;
    if (typeof val === 'string' && val.trim() === '') return true;
    if (Array.isArray(val) && val.length === 0) return true;
    return false;
  };

  // 空值相关操作符
  if (operator === 'isEmpty') return isEmpty(a);
  if (operator === 'isNotEmpty') return !isEmpty(a);

  // 如果任一值为空，非空值操作符返回 false
  if (isEmpty(a) || isEmpty(b)) {
    return false;
  }

  // 类型转换
  const convertForComparison = (val: unknown): unknown => {
    if (typeof val === 'string' && !isNaN(Number(val)) && val.trim() !== '') {
      return Number(val);
    }
    if (typeof val === 'string' && !isNaN(Date.parse(val))) {
      const date = new Date(val);
      if (!isNaN(date.getTime())) return date;
    }
    return val;
  };

  const convertedA = convertForComparison(a);
  const convertedB = convertForComparison(b);

  // 日期比较
  const isDate = (val: unknown): val is Date => val instanceof Date;

  if (isDate(convertedA) && isDate(convertedB)) {
    const timeA = convertedA.getTime();
    const timeB = convertedB.getTime();

    switch (operator) {
      case 'equal': return timeA === timeB;
      case 'notEqual': return timeA !== timeB;
      case 'greaterThan': return timeA > timeB;
      case 'greaterThanOrEqual': return timeA >= timeB;
      case 'lessThan': return timeA < timeB;
      case 'lessThanOrEqual': return timeA <= timeB;
      default: return false;
    }
  }

  // 字符串操作符
  if (typeof convertedA === 'string' && typeof convertedB === 'string') {
    switch (operator) {
      case 'equal': return convertedA === convertedB;
      case 'notEqual': return convertedA !== convertedB;
      case 'contains': return convertedA.includes(convertedB);
      case 'notContains': return !convertedA.includes(convertedB);
      case 'startsWith': return convertedA.startsWith(convertedB);
      case 'endsWith': return convertedA.endsWith(convertedB);
      case 'greaterThan': return convertedA > convertedB;
      case 'lessThan': return convertedA < convertedB;
      default: return false;
    }
  }

  // 数字比较
  if (typeof convertedA === 'number' && typeof convertedB === 'number') {
    switch (operator) {
      case 'equal': return convertedA === convertedB;
      case 'notEqual': return convertedA !== convertedB;
      case 'greaterThan': return convertedA > convertedB;
      case 'greaterThanOrEqual': return convertedA >= convertedB;
      case 'lessThan': return convertedA < convertedB;
      case 'lessThanOrEqual': return convertedA <= convertedB;
      default: return false;
    }
  }

  // 布尔值比较
  if (typeof convertedA === 'boolean' && typeof convertedB === 'boolean') {
    switch (operator) {
      case 'equal': return convertedA === convertedB;
      case 'notEqual': return convertedA !== convertedB;
      default: return false;
    }
  }

  // 默认使用严格等于
  switch (operator) {
    case 'equal': return convertedA === convertedB;
    case 'notEqual': return convertedA !== convertedB;
    default: return false;
  }
}

// 规则执行器类
export class RuleExecutor {
  // 评估单个条件
  static evaluateCondition(
    condition: Condition | CompositeCondition,
    formValues: FormValues,
    schema: FormSchema
  ): { result: boolean; errors: string[] } {
    const errors: string[] = [];

    if (isCompositeCondition(condition)) {
      // 复合条件
      const results: boolean[] = [];
      condition.conditions.forEach((subCondition) => {
        const subResult = this.evaluateCondition(subCondition, formValues, schema);
        results.push(subResult.result);
        errors.push(...subResult.errors);
      });

      let result: boolean;
      if (condition.logic === 'and') {
        result = results.every((r) => r);
      } else {
        result = results.some((r) => r);
      }

      return { result, errors };
    } else {
      // 简单条件
      const fieldValue = formValues[condition.field];
      
      // 检查字段是否存在
      const fieldExists = schema.fields.some((f) => f.name === condition.field);
      if (!fieldExists) {
        errors.push(`条件引用的字段 "${condition.field}" 不存在`);
        return { result: false, errors };
      }

      // 获取比较值
      let compareValue: unknown;
      if (condition.refField !== undefined) {
        // 引用另一个字段的值
        const refFieldExists = schema.fields.some((f) => f.name === condition.refField);
        if (!refFieldExists) {
          errors.push(`条件引用的参照字段 "${condition.refField}" 不存在`);
          return { result: false, errors };
        }
        compareValue = formValues[condition.refField];
      } else {
        compareValue = condition.value;
      }

      // 执行比较
      try {
        const result = compareValues(fieldValue, compareValue, condition.operator);
        return { result, errors };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : '条件评估失败';
        errors.push(`条件评估失败: ${errorMsg}`);
        return { result: false, errors };
      }
    }
  }

  // 执行显示规则
  static executeVisibilityRules(
    schema: FormSchema,
    formValues: FormValues
  ): { visibleFields: string[]; hiddenFields: string[]; errors: string[] } {
    const allFields = schema.fields.map((f) => f.name);
    const visibleFields = new Set(allFields);
    const errors: string[] = [];

    const visibilityRules = schema.rules.filter(
      (r): r is Rule & { type: 'visibility' } => r.type === 'visibility' && r.enabled
    );

    visibilityRules.forEach((rule) => {
      try {
        const { result, errors: conditionErrors } = this.evaluateCondition(
          rule.condition,
          formValues,
          schema
        );
        errors.push(...conditionErrors);

        if (result) {
          // 条件满足，显示目标字段
          visibleFields.add(rule.targetField);
        } else {
          // 条件不满足，隐藏目标字段
          visibleFields.delete(rule.targetField);
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : '规则执行失败';
        errors.push(`显示规则 "${rule.name}" 执行失败: ${errorMsg}`);
      }
    });

    return {
      visibleFields: Array.from(visibleFields),
      hiddenFields: allFields.filter((f) => !visibleFields.has(f)),
      errors,
    };
  }

  // 执行校验规则
  static executeValidationRules(
    schema: FormSchema,
    formValues: FormValues
  ): { validationResults: ValidationResult[]; errors: string[] } {
    const validationResults: ValidationResult[] = [];
    const errors: string[] = [];

    const validationRules = schema.rules.filter(
      (r): r is Rule & { type: 'validation' } => r.type === 'validation' && r.enabled
    );

    validationRules.forEach((rule) => {
      try {
        const { result, errors: conditionErrors } = this.evaluateCondition(
          rule.condition,
          formValues,
          schema
        );
        errors.push(...conditionErrors);

        // 对于校验规则：
        // - 条件结果为 true 表示校验失败（例如：endDate <= startDate）
        // - 条件结果为 false 表示校验通过
        const isValid = !result;

        validationResults.push({
          ruleId: rule.id,
          ruleName: rule.name,
          field: rule.targetField,
          isValid,
          errorMessage: isValid ? undefined : rule.errorMessage,
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : '规则执行失败';
        errors.push(`校验规则 "${rule.name}" 执行失败: ${errorMsg}`);
        validationResults.push({
          ruleId: rule.id,
          ruleName: rule.name,
          field: rule.targetField,
          isValid: false,
          errorMessage: `规则执行错误: ${errorMsg}`,
        });
      }
    });

    // 执行必填校验
    schema.fields.forEach((field) => {
      if (field.required) {
        const value = formValues[field.name];
        const isEmpty =
          value === null ||
          value === undefined ||
          (typeof value === 'string' && value.trim() === '') ||
          (typeof value === 'number' && isNaN(value));

        validationResults.push({
          ruleId: `required-${field.name}`,
          ruleName: `${field.label} 必填校验`,
          field: field.name,
          isValid: !isEmpty,
          errorMessage: isEmpty ? `${field.label} 为必填项` : undefined,
        });
      }
    });

    return { validationResults, errors };
  }

  // 执行计算规则
  static executeCalculationRules(
    schema: FormSchema,
    formValues: FormValues
  ): { calculatedValues: CalculatedValue[]; errors: string[] } {
    const calculatedValues: CalculatedValue[] = [];
    const errors: string[] = [];

    const calculationRules = schema.rules.filter(
      (r): r is Rule & { type: 'calculation' } => r.type === 'calculation' && r.enabled
    );

    const getFieldValue = (fieldName: string): number => {
      const value = formValues[fieldName];
      if (value === null || value === undefined || value === '') {
        return 0;
      }
      const num = Number(value);
      return isNaN(num) ? 0 : num;
    };

    calculationRules.forEach((rule) => {
      try {
        // 检查目标字段是否存在
        const targetFieldExists = schema.fields.some((f) => f.name === rule.targetField);
        if (!targetFieldExists) {
          errors.push(`计算规则 "${rule.name}" 的目标字段 "${rule.targetField}" 不存在`);
          return;
        }

        // 检查引用字段
        const invalidFields: string[] = [];
        rule.fields.forEach((fieldName) => {
          const fieldExists = schema.fields.some((f) => f.name === fieldName);
          if (!fieldExists) {
            invalidFields.push(fieldName);
          }
        });

        if (invalidFields.length > 0) {
          errors.push(
            `计算规则 "${rule.name}" 引用的字段不存在: ${invalidFields.join(', ')}`
          );
          return;
        }

        // 获取所有字段值
        const values = rule.fields.map(getFieldValue);

        let result: number;

        switch (rule.operation) {
          case 'add':
            if (values.length < 2) {
              errors.push(`计算规则 "${rule.name}" 需要至少 2 个字段进行加法运算`);
              return;
            }
            result = values.reduce((a, b) => a + b, 0);
            break;

          case 'subtract':
            if (values.length < 2) {
              errors.push(`计算规则 "${rule.name}" 需要至少 2 个字段进行减法运算`);
              return;
            }
            result = values[0];
            for (let i = 1; i < values.length; i++) {
              result -= values[i];
            }
            break;

          case 'multiply':
            if (values.length < 2) {
              errors.push(`计算规则 "${rule.name}" 需要至少 2 个字段进行乘法运算`);
              return;
            }
            result = values.reduce((a, b) => a * b, 1);
            break;

          case 'divide':
            if (values.length !== 2) {
              errors.push(`计算规则 "${rule.name}" 需要正好 2 个字段进行除法运算`);
              return;
            }
            if (values[1] === 0) {
              errors.push(`计算规则 "${rule.name}" 除数不能为零`);
              result = 0;
              break;
            }
            result = values[0] / values[1];
            break;

          case 'sum':
            result = values.reduce((a, b) => a + b, 0);
            break;

          case 'average':
            if (values.length === 0) {
              result = 0;
            } else {
              result = values.reduce((a, b) => a + b, 0) / values.length;
            }
            break;

          case 'min':
            if (values.length === 0) {
              result = 0;
            } else {
              result = Math.min(...values);
            }
            break;

          case 'max':
            if (values.length === 0) {
              result = 0;
            } else {
              result = Math.max(...values);
            }
            break;

          default:
            errors.push(`计算规则 "${rule.name}" 使用了不支持的操作符: ${rule.operation}`);
            return;
        }

        // 处理 NaN 和 Infinity
        if (!isFinite(result)) {
          result = rule.defaultValue ?? 0;
        }

        calculatedValues.push({
          field: rule.targetField,
          value: result,
        });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : '计算规则执行失败';
        errors.push(`计算规则 "${rule.name}" 执行失败: ${errorMsg}`);
      }
    });

    return { calculatedValues, errors };
  }

  // 执行启用规则
  static executeEnabledRules(
    schema: FormSchema,
    formValues: FormValues
  ): { enabledFields: string[]; disabledFields: string[]; errors: string[] } {
    const allFields = schema.fields.map((f) => f.name);
    const enabledFields = new Set(allFields);
    const errors: string[] = [];

    const enabledRules = schema.rules.filter(
      (r): r is Rule & { type: 'enabled' } => r.type === 'enabled' && r.enabled
    );

    enabledRules.forEach((rule) => {
      try {
        const { result, errors: conditionErrors } = this.evaluateCondition(
          rule.condition,
          formValues,
          schema
        );
        errors.push(...conditionErrors);

        if (result) {
          // 条件满足，启用目标字段
          enabledFields.add(rule.targetField);
        } else {
          // 条件不满足，禁用目标字段
          enabledFields.delete(rule.targetField);
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : '规则执行失败';
        errors.push(`启用规则 "${rule.name}" 执行失败: ${errorMsg}`);
      }
    });

    return {
      enabledFields: Array.from(enabledFields),
      disabledFields: allFields.filter((f) => !enabledFields.has(f)),
      errors,
    };
  }

  // 执行所有规则（主入口）
  static execute(schema: FormSchema, formValues: FormValues): ExecutionResult {
    const allErrors: string[] = [];

    // 1. 执行显示规则
    const visibilityResult = this.executeVisibilityRules(schema, formValues);
    allErrors.push(...visibilityResult.errors);

    // 2. 执行启用规则
    const enabledResult = this.executeEnabledRules(schema, formValues);
    allErrors.push(...enabledResult.errors);

    // 3. 执行计算规则
    const calculationResult = this.executeCalculationRules(schema, formValues);
    allErrors.push(...calculationResult.errors);

    // 4. 应用计算结果到表单值（用于后续校验）
    const updatedValues = { ...formValues };
    calculationResult.calculatedValues.forEach(({ field, value }) => {
      updatedValues[field] = value;
    });

    // 5. 执行校验规则
    const validationResult = this.executeValidationRules(schema, updatedValues);
    allErrors.push(...validationResult.errors);

    // 计算整体校验是否通过
    const isValid = validationResult.validationResults.every((r) => r.isValid);

    return {
      visibleFields: visibilityResult.visibleFields,
      hiddenFields: visibilityResult.hiddenFields,
      enabledFields: enabledResult.enabledFields,
      disabledFields: enabledResult.disabledFields,
      validationResults: validationResult.validationResults,
      calculatedValues: calculationResult.calculatedValues,
      errors: allErrors,
      isValid,
    };
  }

  // 验证规则配置
  static validateRule(rule: Rule, schema: FormSchema): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 检查必填属性
    if (!rule.id) {
      errors.push('规则缺少 id 属性');
    }
    if (!rule.name) {
      errors.push('规则缺少 name 属性');
    }

    // 根据规则类型进行特定验证
    switch (rule.type) {
      case 'visibility':
      case 'enabled':
        if (!rule.targetField) {
          errors.push(`${rule.type === 'visibility' ? '显示' : '启用'}规则缺少目标字段`);
        } else {
          const targetExists = schema.fields.some((f) => f.name === rule.targetField);
          if (!targetExists) {
            errors.push(`目标字段 "${rule.targetField}" 不存在`);
          }
        }
        if (!rule.condition) {
          errors.push(`${rule.type === 'visibility' ? '显示' : '启用'}规则缺少条件`);
        }
        break;

      case 'validation':
        if (!rule.condition) {
          errors.push('校验规则缺少条件');
        }
        if (!rule.errorMessage) {
          errors.push('校验规则缺少错误提示信息');
        }
        break;

      case 'calculation':
        if (!rule.targetField) {
          errors.push('计算规则缺少目标字段');
        } else {
          const targetExists = schema.fields.some((f) => f.name === rule.targetField);
          if (!targetExists) {
            errors.push(`目标字段 "${rule.targetField}" 不存在`);
          }
        }
        if (!rule.fields || rule.fields.length === 0) {
          errors.push('计算规则缺少参与计算的字段');
        } else {
          rule.fields.forEach((fieldName) => {
            const fieldExists = schema.fields.some((f) => f.name === fieldName);
            if (!fieldExists) {
              errors.push(`计算字段 "${fieldName}" 不存在`);
            }
          });
        }
        if (!rule.operation) {
          errors.push('计算规则缺少操作符');
        }
        break;
    }

    return { valid: errors.length === 0, errors };
  }

  // 验证整个 Schema
  static validateSchema(schema: FormSchema): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 验证基本信息
    if (!schema.formId) {
      errors.push('表单缺少 formId');
    }
    if (!schema.formName) {
      errors.push('表单缺少 formName');
    }
    if (!schema.fields || !Array.isArray(schema.fields)) {
      errors.push('表单缺少 fields 数组');
    }

    // 验证字段
    if (schema.fields) {
      const fieldNames = new Set<string>();
      schema.fields.forEach((field, index) => {
        if (!field.id) {
          errors.push(`字段 ${index} 缺少 id`);
        }
        if (!field.name) {
          errors.push(`字段 ${index} 缺少 name`);
        } else {
          if (fieldNames.has(field.name)) {
            errors.push(`字段名 "${field.name}" 重复`);
          }
          fieldNames.add(field.name);
        }
        if (!field.label) {
          errors.push(`字段 ${field.name || index} 缺少 label`);
        }
        // 验证下拉字段
        if (field.type === 'select' && (!field.options || field.options.length === 0)) {
          errors.push(`下拉字段 "${field.name}" 缺少选项配置`);
        }
      });
    }

    // 验证规则
    if (schema.rules) {
      schema.rules.forEach((rule) => {
        const ruleValidation = this.validateRule(rule, schema);
        if (!ruleValidation.valid) {
          errors.push(...ruleValidation.errors.map((e) => `规则 "${rule.name}": ${e}`));
        }
      });
    }

    return { valid: errors.length === 0, errors };
  }
}
