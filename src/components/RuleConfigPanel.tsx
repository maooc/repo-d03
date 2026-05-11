import { useState } from 'react';
import {
  FormSchema,
  Rule,
  Condition,
  ConditionOperator,
  CalculationOperation,
  ExecutionResult,
  RuleType,
} from '../types';
import { RuleExecutor } from '../utils/ruleExecutor';

interface RuleConfigPanelProps {
  schema: FormSchema;
  onSchemaChange: (schema: FormSchema) => void;
  executionResult: ExecutionResult | null;
}

// 生成唯一 ID
const generateId = () => `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// 运算符标签
const operatorLabels: Record<ConditionOperator, string> = {
  equal: '等于',
  notEqual: '不等于',
  greaterThan: '大于',
  greaterThanOrEqual: '大于等于',
  lessThan: '小于',
  lessThanOrEqual: '小于等于',
  contains: '包含',
  notContains: '不包含',
  startsWith: '以...开头',
  endsWith: '以...结尾',
  isEmpty: '为空',
  isNotEmpty: '不为空',
};

// 计算操作符标签
const calculationOperationLabels: Record<CalculationOperation, string> = {
  add: '加法 (+)',
  subtract: '减法 (-)',
  multiply: '乘法 (*)',
  divide: '除法 (/)',
  sum: '求和',
  average: '平均值',
  min: '最小值',
  max: '最大值',
};

// 规则类型标签
const ruleTypeLabels: Record<RuleType, string> = {
  visibility: '显示规则',
  validation: '校验规则',
  calculation: '计算规则',
  enabled: '启用规则',
};

function RuleConfigPanel({ schema, onSchemaChange, executionResult }: RuleConfigPanelProps) {
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const fieldOptions = schema.fields.map((f) => ({ label: f.label || f.name, value: f.name }));

  // 获取字段名
  const getFieldName = (fieldValue: string) => {
    const field = schema.fields.find((f) => f.name === fieldValue);
    return field?.label || fieldValue;
  };

  // 添加规则
  const addRule = (type: RuleType) => {
    let newRule: Rule;
    const firstFieldName = schema.fields[0]?.name || '';

    if (type === 'visibility') {
      newRule = {
        id: generateId(),
        type: 'visibility',
        name: '',
        description: '',
        enabled: true,
        condition: {
          operator: 'equal',
          field: firstFieldName,
          value: '',
        },
        targetField: firstFieldName,
      };
    } else if (type === 'enabled') {
      newRule = {
        id: generateId(),
        type: 'enabled',
        name: '',
        description: '',
        enabled: true,
        condition: {
          operator: 'equal',
          field: firstFieldName,
          value: '',
        },
        targetField: firstFieldName,
      };
    } else if (type === 'validation') {
      newRule = {
        id: generateId(),
        type: 'validation',
        name: '',
        description: '',
        enabled: true,
        condition: {
          operator: 'equal',
          field: firstFieldName,
          value: '',
        },
        errorMessage: '',
      };
    } else if (type === 'calculation') {
      newRule = {
        id: generateId(),
        type: 'calculation',
        name: '',
        description: '',
        enabled: true,
        operation: 'add',
        fields: [],
        targetField: firstFieldName,
      };
    } else {
      return;
    }

    const newSchema = {
      ...schema,
      rules: [...schema.rules, newRule],
    };
    onSchemaChange(newSchema);
    setExpandedRuleId(newRule.id);
  };

  // 删除规则
  const removeRule = (ruleId: string) => {
    const newRules = schema.rules.filter((r) => r.id !== ruleId);
    onSchemaChange({
      ...schema,
      rules: newRules,
    });
  };

  // 更新规则
  const updateRule = (ruleId: string, updates: Partial<Rule>) => {
    const newRules = schema.rules.map((rule) =>
      rule.id === ruleId ? ({ ...rule, ...updates } as Rule) : rule
    );
    onSchemaChange({
      ...schema,
      rules: newRules,
    });
  };

  // 更新条件
  const updateCondition = (
    ruleId: string,
    conditionUpdates: Partial<Condition>
  ) => {
    const newRules = schema.rules.map((rule) => {
      if (rule.id === ruleId && 'condition' in rule) {
        return {
          ...rule,
          condition: {
            ...(rule.condition as Condition),
            ...conditionUpdates,
          },
        } as Rule;
      }
      return rule;
    });
    onSchemaChange({
      ...schema,
      rules: newRules,
    });
  };

  // 切换展开状态
  const toggleExpand = (ruleId: string) => {
    setExpandedRuleId(expandedRuleId === ruleId ? null : ruleId);
  };

  // 获取规则验证状态
  const getRuleValidation = (rule: Rule) => {
    return RuleExecutor.validateRule(rule, schema);
  };

  // 获取规则执行状态
  const getRuleExecutionStatus = (rule: Rule) => {
    if (!executionResult) return null;

    if (rule.type === 'visibility') {
      const isVisible = executionResult.visibleFields.includes(rule.targetField);
      return { status: isVisible ? 'active' : 'inactive', message: isVisible ? '已显示' : '已隐藏' };
    }

    if (rule.type === 'enabled') {
      const isEnabled = executionResult.enabledFields.includes(rule.targetField);
      return { status: isEnabled ? 'active' : 'inactive', message: isEnabled ? '已启用' : '已禁用' };
    }

    if (rule.type === 'validation') {
      const result = executionResult.validationResults.find((r) => r.ruleId === rule.id);
      if (result) {
        return {
          status: result.isValid ? 'active' : 'error',
          message: result.isValid ? '校验通过' : `校验失败: ${result.errorMessage}`,
        };
      }
    }

    if (rule.type === 'calculation') {
      const calc = executionResult.calculatedValues.find((c) => c.field === rule.targetField);
      if (calc) {
        return { status: 'active', message: `计算结果: ${calc.value}` };
      }
    }

    return null;
  };

  // 比较运算符
  const comparisonOperators: ConditionOperator[] = [
    'equal', 'notEqual', 'greaterThan', 'greaterThanOrEqual',
    'lessThan', 'lessThanOrEqual',
  ];

  // 字符串运算符
  const stringOperators: ConditionOperator[] = [
    'contains', 'notContains', 'startsWith', 'endsWith',
  ];

  // 空值运算符
  const emptyOperators: ConditionOperator[] = ['isEmpty', 'isNotEmpty'];

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>规则配置</h2>
      </div>
      <div className="panel-content">
        {/* 添加规则按钮 */}
        <div className="add-rule-section">
          <h3>添加规则</h3>
          <div className="add-rule-buttons">
            {(['visibility', 'validation', 'calculation', 'enabled'] as RuleType[]).map(
              (type) => (
                <button
                  key={type}
                  className="btn-secondary"
                  onClick={() => addRule(type)}
                >
                  + {ruleTypeLabels[type]}
                </button>
              )
            )}
          </div>
        </div>

        {/* 规则执行状态 */}
        {executionResult && executionResult.errors.length > 0 && (
          <div
            className="rules-execution-status"
            style={{
              backgroundColor: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fecaca',
            }}
          >
            <strong>执行错误:</strong>
            <ul style={{ margin: '0.5rem 0 0 1.5rem' }}>
              {executionResult.errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 规则列表 */}
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.75rem' }}>
            已添加规则 ({schema.rules.length})
          </h3>

          {schema.rules.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
              暂无规则，请添加
            </div>
          ) : (
            schema.rules.map((rule) => {
              const validation = getRuleValidation(rule);
              const executionStatus = getRuleExecutionStatus(rule);

              return (
                <div
                  key={rule.id}
                  className={`rule-card ${validation.valid ? '' : 'invalid'}`}
                >
                  <div className="rule-card-header">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className={`rule-type-badge ${rule.type}`}>
                          {ruleTypeLabels[rule.type]}
                        </span>
                        <span
                          style={{
                            fontWeight: 500,
                            color: rule.name ? '#111827' : '#9ca3af',
                          }}
                        >
                          {rule.name || '未命名规则'}
                        </span>
                        <div
                          className={`rule-status ${rule.enabled ? 'active' : 'inactive'}`}
                        >
                          {rule.enabled ? '已启用' : '已禁用'}
                        </div>
                      </div>
                      {executionStatus && (
                        <div
                          style={{
                            fontSize: '0.75rem',
                            color:
                              executionStatus.status === 'error'
                                ? '#dc2626'
                                : executionStatus.status === 'active'
                                ? '#059669'
                                : '#6b7280',
                          }}
                        >
                          {executionStatus.message}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        className="btn-sm btn-secondary"
                        onClick={() => toggleExpand(rule.id)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                      >
                        {expandedRuleId === rule.id ? '收起' : '展开'}
                      </button>
                      <button
                        className="btn-sm btn-danger"
                        onClick={() => removeRule(rule.id)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                      >
                        删除
                      </button>
                    </div>
                  </div>

                  {!validation.valid && (
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#dc2626',
                        marginBottom: '0.75rem',
                        padding: '0.5rem',
                        backgroundColor: '#fef2f2',
                        borderRadius: '4px',
                      }}
                    >
                      <strong>配置错误:</strong>
                      <ul style={{ margin: '0.25rem 0 0 1.25rem' }}>
                        {validation.errors.map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {expandedRuleId === rule.id && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <div className="rule-form-group">
                        <label>规则名称</label>
                        <input
                          type="text"
                          value={rule.name}
                          onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                          placeholder="请输入规则名称"
                        />
                      </div>

                      <div className="rule-form-group">
                        <label>规则描述</label>
                        <textarea
                          value={rule.description || ''}
                          onChange={(e) =>
                            updateRule(rule.id, { description: e.target.value })
                          }
                          placeholder="请输入规则描述（可选）"
                          rows={2}
                        />
                      </div>

                      <div className="rule-form-group checkbox-group">
                        <input
                          type="checkbox"
                          id={`enabled-${rule.id}`}
                          checked={rule.enabled}
                          onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                        />
                        <label htmlFor={`enabled-${rule.id}`}>启用此规则</label>
                      </div>

                      {/* 显示规则和启用规则配置 */}
                      {(rule.type === 'visibility' || rule.type === 'enabled') && (
                        <>
                          <div className="rule-form-group">
                            <label>目标字段</label>
                            <select
                              value={(rule as { targetField: string }).targetField}
                              onChange={(e) =>
                                updateRule(rule.id, { targetField: e.target.value } as Partial<Rule>)
                              }
                            >
                              <option value="">请选择目标字段</option>
                              {fieldOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                              {rule.type === 'visibility'
                                ? '当条件满足时，此字段将显示'
                                : '当条件满足时，此字段将启用'}
                            </div>
                          </div>

                          <div className="rule-form-group">
                            <label>条件配置</label>
                          </div>

                          <div className="rule-form-group">
                            <label>字段</label>
                            <select
                              value={(rule.condition as Condition).field || ''}
                              onChange={(e) =>
                                updateCondition(rule.id, { field: e.target.value })
                              }
                            >
                              <option value="">请选择字段</option>
                              {fieldOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="rule-form-group">
                            <label>比较运算符</label>
                            <select
                              value={(rule.condition as Condition).operator}
                              onChange={(e) =>
                                updateCondition(rule.id, {
                                  operator: e.target.value as ConditionOperator,
                                })
                              }
                            >
                              <optgroup label="比较运算">
                                {comparisonOperators.map((op) => (
                                  <option key={op} value={op}>
                                    {operatorLabels[op]}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="字符串运算">
                                {stringOperators.map((op) => (
                                  <option key={op} value={op}>
                                    {operatorLabels[op]}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="空值判断">
                                {emptyOperators.map((op) => (
                                  <option key={op} value={op}>
                                    {operatorLabels[op]}
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                          </div>

                          {!emptyOperators.includes((rule.condition as Condition).operator) && (
                            <>
                              <div className="rule-form-group">
                                <label>比较方式</label>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: 0 }}>
                                    <input
                                      type="radio"
                                      name={`compare-type-${rule.id}`}
                                      checked={!(rule.condition as Condition).refField}
                                      onChange={() =>
                                        updateCondition(rule.id, { refField: undefined, value: '' })
                                      }
                                    />
                                    <span>与固定值比较</span>
                                  </label>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: 0 }}>
                                    <input
                                      type="radio"
                                      name={`compare-type-${rule.id}`}
                                      checked={!!(rule.condition as Condition).refField}
                                      onChange={() =>
                                        updateCondition(rule.id, {
                                          refField: fieldOptions[0]?.value || '',
                                          value: undefined,
                                        })
                                      }
                                    />
                                    <span>与其他字段比较</span>
                                  </label>
                                </div>
                              </div>

                              {(rule.condition as Condition).refField ? (
                                <div className="rule-form-group">
                                  <label>参照字段</label>
                                  <select
                                    value={(rule.condition as Condition).refField || ''}
                                    onChange={(e) =>
                                      updateCondition(rule.id, { refField: e.target.value })
                                    }
                                  >
                                    <option value="">请选择参照字段</option>
                                    {fieldOptions.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                                    条件字段的值将与此字段的值进行比较
                                  </div>
                                </div>
                              ) : (
                                <div className="rule-form-group">
                                  <label>比较值</label>
                                  <input
                                    type="text"
                                    value={(rule.condition as Condition).value as string || ''}
                                    onChange={(e) =>
                                      updateCondition(rule.id, { value: e.target.value })
                                    }
                                    placeholder="请输入比较值"
                                  />
                                </div>
                              )}
                            </>
                          )}

                          {/* 规则预览 */}
                          <div
                            style={{
                              padding: '0.75rem',
                              backgroundColor: '#f8fafc',
                              borderRadius: '6px',
                              fontSize: '0.875rem',
                              color: '#374151',
                            }}
                          >
                            <strong>规则预览:</strong>
                            <div style={{ marginTop: '0.25rem' }}>
                              {rule.type === 'visibility' ? '显示' : '启用'}
                              {' '}
                              <span style={{ fontWeight: 500 }}>
                                {getFieldName((rule as { targetField: string }).targetField) || '目标字段'}
                              </span>
                              {' '}
                              当
                              {' '}
                              <span style={{ fontWeight: 500 }}>
                                {getFieldName((rule.condition as Condition).field) || '字段'}
                              </span>
                              {' '}
                              <span style={{ fontWeight: 500 }}>
                                {operatorLabels[(rule.condition as Condition).operator]}
                              </span>
                              {' '}
                              {(rule.condition as Condition).refField ? (
                                <span style={{ fontWeight: 500 }}>
                                  {getFieldName((rule.condition as Condition).refField!) || '参照字段'}
                                </span>
                              ) : !emptyOperators.includes((rule.condition as Condition).operator) ? (
                                <span style={{ fontWeight: 500 }}>
                                  {(rule.condition as Condition).value !== undefined &&
                                  (rule.condition as Condition).value !== ''
                                    ? String((rule.condition as Condition).value)
                                    : '比较值'}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </>
                      )}

                      {/* 校验规则配置 */}
                      {rule.type === 'validation' && (
                        <>
                          <div className="rule-form-group">
                            <label>目标字段（可选）</label>
                            <select
                              value={(rule as { targetField?: string }).targetField || ''}
                              onChange={(e) =>
                                updateRule(rule.id, {
                                  targetField: e.target.value || undefined,
                                } as Partial<Rule>)
                              }
                            >
                              <option value="">全局校验（不绑定特定字段）</option>
                              {fieldOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="rule-form-group">
                            <label>错误提示信息</label>
                            <input
                              type="text"
                              value={(rule as { errorMessage: string }).errorMessage}
                              onChange={(e) =>
                                updateRule(rule.id, { errorMessage: e.target.value } as Partial<Rule>)
                              }
                              placeholder="请输入校验失败时的错误提示"
                            />
                          </div>

                          <div className="rule-form-group">
                            <label>校验条件（当此条件满足时，校验失败）</label>
                          </div>

                          <div className="rule-form-group">
                            <label>字段</label>
                            <select
                              value={(rule.condition as Condition).field || ''}
                              onChange={(e) =>
                                updateCondition(rule.id, { field: e.target.value })
                              }
                            >
                              <option value="">请选择字段</option>
                              {fieldOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="rule-form-group">
                            <label>比较运算符</label>
                            <select
                              value={(rule.condition as Condition).operator}
                              onChange={(e) =>
                                updateCondition(rule.id, {
                                  operator: e.target.value as ConditionOperator,
                                })
                              }
                            >
                              <optgroup label="比较运算">
                                {comparisonOperators.map((op) => (
                                  <option key={op} value={op}>
                                    {operatorLabels[op]}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="字符串运算">
                                {stringOperators.map((op) => (
                                  <option key={op} value={op}>
                                    {operatorLabels[op]}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="空值判断">
                                {emptyOperators.map((op) => (
                                  <option key={op} value={op}>
                                    {operatorLabels[op]}
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                              当此条件满足时，校验失败并显示错误信息
                            </div>
                          </div>

                          {!emptyOperators.includes((rule.condition as Condition).operator) && (
                            <>
                              <div className="rule-form-group">
                                <label>比较方式</label>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: 0 }}>
                                    <input
                                      type="radio"
                                      name={`validate-compare-type-${rule.id}`}
                                      checked={!(rule.condition as Condition).refField}
                                      onChange={() =>
                                        updateCondition(rule.id, { refField: undefined, value: '' })
                                      }
                                    />
                                    <span>与固定值比较</span>
                                  </label>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: 0 }}>
                                    <input
                                      type="radio"
                                      name={`validate-compare-type-${rule.id}`}
                                      checked={!!(rule.condition as Condition).refField}
                                      onChange={() =>
                                        updateCondition(rule.id, {
                                          refField: fieldOptions[0]?.value || '',
                                          value: undefined,
                                        })
                                      }
                                    />
                                    <span>与其他字段比较</span>
                                  </label>
                                </div>
                              </div>

                              {(rule.condition as Condition).refField ? (
                                <div className="rule-form-group">
                                  <label>参照字段</label>
                                  <select
                                    value={(rule.condition as Condition).refField || ''}
                                    onChange={(e) =>
                                      updateCondition(rule.id, { refField: e.target.value })
                                    }
                                  >
                                    <option value="">请选择参照字段</option>
                                    {fieldOptions.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                                    例如：结束日期 小于等于 开始日期（校验失败）
                                  </div>
                                </div>
                              ) : (
                                <div className="rule-form-group">
                                  <label>比较值</label>
                                  <input
                                    type="text"
                                    value={(rule.condition as Condition).value as string || ''}
                                    onChange={(e) =>
                                      updateCondition(rule.id, { value: e.target.value })
                                    }
                                    placeholder="请输入比较值"
                                  />
                                </div>
                              )}
                            </>
                          )}

                          {/* 规则预览 */}
                          <div
                            style={{
                              padding: '0.75rem',
                              backgroundColor: '#fef3c7',
                              borderRadius: '6px',
                              fontSize: '0.875rem',
                              color: '#92400e',
                            }}
                          >
                            <strong>校验规则预览:</strong>
                            <div style={{ marginTop: '0.25rem' }}>
                              如果
                              {' '}
                              <span style={{ fontWeight: 500 }}>
                                {getFieldName((rule.condition as Condition).field) || '字段'}
                              </span>
                              {' '}
                              <span style={{ fontWeight: 500 }}>
                                {operatorLabels[(rule.condition as Condition).operator]}
                              </span>
                              {' '}
                              {(rule.condition as Condition).refField ? (
                                <span style={{ fontWeight: 500 }}>
                                  {getFieldName((rule.condition as Condition).refField!) || '参照字段'}
                                </span>
                              ) : !emptyOperators.includes((rule.condition as Condition).operator) ? (
                                <span style={{ fontWeight: 500 }}>
                                  {(rule.condition as Condition).value !== undefined &&
                                  (rule.condition as Condition).value !== ''
                                    ? String((rule.condition as Condition).value)
                                    : '比较值'}
                                </span>
                              ) : null}
                              ，则
                              <span style={{ fontWeight: 500 }}>校验失败</span>
                              ，提示：
                              <span style={{ fontWeight: 500 }}>
                                {(rule as { errorMessage: string }).errorMessage || '错误信息'}
                              </span>
                            </div>
                          </div>
                        </>
                      )}

                      {/* 计算规则配置 */}
                      {rule.type === 'calculation' && (
                        <>
                          <div className="rule-form-group">
                            <label>计算操作</label>
                            <select
                              value={(rule as { operation: CalculationOperation }).operation}
                              onChange={(e) =>
                                updateRule(rule.id, {
                                  operation: e.target.value as CalculationOperation,
                                } as Partial<Rule>)
                              }
                            >
                              {Object.entries(calculationOperationLabels).map(([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="rule-form-group">
                            <label>参与计算的字段</label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {fieldOptions.map((option) => (
                                <label
                                  key={option.value}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    marginBottom: 0,
                                    fontSize: '0.875rem',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={(rule as { fields: string[] }).fields.includes(
                                      option.value
                                    )}
                                    onChange={(e) => {
                                      const currentFields = (rule as { fields: string[] }).fields;
                                      let newFields: string[];
                                      if (e.target.checked) {
                                        newFields = [...currentFields, option.value];
                                      } else {
                                        newFields = currentFields.filter(
                                          (f) => f !== option.value
                                        );
                                      }
                                      updateRule(rule.id, { fields: newFields } as Partial<Rule>);
                                    }}
                                  />
                                  <span>{option.label}</span>
                                </label>
                              ))}
                            </div>
                          </div>

                          <div className="rule-form-group">
                            <label>目标字段（计算结果存储位置）</label>
                            <select
                              value={(rule as { targetField: string }).targetField}
                              onChange={(e) =>
                                updateRule(rule.id, { targetField: e.target.value } as Partial<Rule>)
                              }
                            >
                              <option value="">请选择目标字段</option>
                              {fieldOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                              建议选择数字类型的字段作为目标字段
                            </div>
                          </div>

                          {/* 规则预览 */}
                          <div
                            style={{
                              padding: '0.75rem',
                              backgroundColor: '#dcfce7',
                              borderRadius: '6px',
                              fontSize: '0.875rem',
                              color: '#15803d',
                            }}
                          >
                            <strong>计算规则预览:</strong>
                            <div style={{ marginTop: '0.25rem' }}>
                              <span style={{ fontWeight: 500 }}>
                                {getFieldName((rule as { targetField: string }).targetField) || '目标字段'}
                              </span>
                              {' = '}
                              {(rule as { fields: string[] }).fields.length > 0
                                ? (rule as { fields: string[] }).fields
                                    .map((f) => getFieldName(f))
                                    .join(` ${getOperationSymbol((rule as { operation: CalculationOperation }).operation)} `)
                                : '选择字段'}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function getOperationSymbol(operation: CalculationOperation): string {
  switch (operation) {
    case 'add':
    case 'sum':
      return '+';
    case 'subtract':
      return '-';
    case 'multiply':
      return '*';
    case 'divide':
      return '/';
    case 'average':
      return 'avg';
    case 'min':
      return 'min';
    case 'max':
      return 'max';
    default:
      return '?';
  }
}

export default RuleConfigPanel;
