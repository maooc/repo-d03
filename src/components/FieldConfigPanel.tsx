import { useState } from 'react';
import { FormSchema, FormField, FieldType, SelectOption } from '../types';

interface FieldConfigPanelProps {
  schema: FormSchema;
  onSchemaChange: (schema: FormSchema) => void;
}

// 生成唯一 ID
const generateId = () => `field-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// 默认字段配置
const getDefaultField = (type: FieldType): FormField => {
  const id = generateId();

  switch (type) {
    case 'text':
      return {
        id,
        type: 'text',
        label: '',
        name: '',
        required: false,
        placeholder: '',
        defaultValue: '',
      };
    case 'number':
      return {
        id,
        type: 'number',
        label: '',
        name: '',
        required: false,
        placeholder: '',
        defaultValue: 0,
      };
    case 'select':
      return {
        id,
        type: 'select',
        label: '',
        name: '',
        required: false,
        placeholder: '',
        defaultValue: '',
        options: [
          { label: '选项1', value: 'option1' },
          { label: '选项2', value: 'option2' },
        ],
      };
    case 'date':
      return {
        id,
        type: 'date',
        label: '',
        name: '',
        required: false,
        placeholder: '',
        defaultValue: '',
      };
    default:
      return {
        id,
        type: 'text',
        label: '',
        name: '',
        required: false,
        placeholder: '',
        defaultValue: '',
      };
  }
};

function FieldConfigPanel({ schema, onSchemaChange }: FieldConfigPanelProps) {
  const [expandedFieldId, setExpandedFieldId] = useState<string | null>(null);

  // 添加字段
  const addField = (type: FieldType) => {
    const newField = getDefaultField(type);
    const newSchema = {
      ...schema,
      fields: [...schema.fields, newField],
    };
    onSchemaChange(newSchema);
    setExpandedFieldId(newField.id);
  };

  // 删除字段
  const removeField = (fieldId: string) => {
    const newFields = schema.fields.filter((f) => f.id !== fieldId);
    const newRules = schema.rules.filter((rule) => {
      if ('targetField' in rule && rule.targetField) {
        const targetField = schema.fields.find((f) => f.id === fieldId);
        if (targetField && rule.targetField === targetField.name) {
          return false;
        }
      }
      if ('condition' in rule && rule.condition) {
        const checkCondition = (condition: unknown): boolean => {
          if (condition && typeof condition === 'object') {
            if ('field' in condition) {
              const targetField = schema.fields.find((f) => f.id === fieldId);
              if (targetField && (condition as { field: string }).field === targetField.name) {
                return false;
              }
            }
            if ('refField' in condition) {
              const targetField = schema.fields.find((f) => f.id === fieldId);
              if (targetField && (condition as { refField: string }).refField === targetField.name) {
                return false;
              }
            }
            if ('conditions' in condition) {
              const conditions = (condition as { conditions: unknown[] }).conditions;
              return conditions.every(checkCondition);
            }
          }
          return true;
        };
        if (!checkCondition(rule.condition)) {
          return false;
        }
      }
      if ('fields' in rule && Array.isArray((rule as { fields: string[] }).fields)) {
        const targetField = schema.fields.find((f) => f.id === fieldId);
        if (targetField && (rule as { fields: string[] }).fields.includes(targetField.name)) {
          return false;
        }
      }
      return true;
    });

    onSchemaChange({
      ...schema,
      fields: newFields,
      rules: newRules,
    });
  };

  // 更新字段
  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    const newFields = schema.fields.map((field) =>
      field.id === fieldId ? ({ ...field, ...updates } as FormField) : field
    );
    onSchemaChange({
      ...schema,
      fields: newFields,
    });
  };

  // 更新下拉选项
  const updateSelectOption = (
    fieldId: string,
    optionIndex: number,
    updates: Partial<SelectOption>
  ) => {
    const newFields = schema.fields.map((field) => {
      if (field.id === fieldId && field.type === 'select') {
        const newOptions = [...field.options];
        newOptions[optionIndex] = { ...newOptions[optionIndex], ...updates };
        return { ...field, options: newOptions } as FormField;
      }
      return field;
    });
    onSchemaChange({
      ...schema,
      fields: newFields,
    });
  };

  // 添加下拉选项
  const addSelectOption = (fieldId: string) => {
    const newFields = schema.fields.map((field) => {
      if (field.id === fieldId && field.type === 'select') {
        const newIndex = field.options.length + 1;
        return {
          ...field,
          options: [
            ...field.options,
            { label: `选项${newIndex}`, value: `option${newIndex}` },
          ],
        } as FormField;
      }
      return field;
    });
    onSchemaChange({
      ...schema,
      fields: newFields,
    });
  };

  // 删除下拉选项
  const removeSelectOption = (fieldId: string, optionIndex: number) => {
    const newFields = schema.fields.map((field) => {
      if (field.id === fieldId && field.type === 'select') {
        const newOptions = field.options.filter((_, index) => index !== optionIndex);
        return { ...field, options: newOptions } as FormField;
      }
      return field;
    });
    onSchemaChange({
      ...schema,
      fields: newFields,
    });
  };

  // 切换展开状态
  const toggleExpand = (fieldId: string) => {
    setExpandedFieldId(expandedFieldId === fieldId ? null : fieldId);
  };

  const fieldTypeLabels: Record<FieldType, string> = {
    text: '文本',
    number: '数字',
    select: '下拉',
    date: '日期',
  };

  const fieldTypeIcons: Record<FieldType, string> = {
    text: '📝',
    number: '🔢',
    select: '📋',
    date: '📅',
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>字段配置</h2>
      </div>
      <div className="panel-content">
        {/* 添加字段按钮 */}
        <div className="add-field-section">
          <h3>添加字段</h3>
          <div className="add-field-buttons">
            {(['text', 'number', 'select', 'date'] as FieldType[]).map((type) => (
              <button
                key={type}
                className="btn-secondary add-field-btn"
                onClick={() => addField(type)}
              >
                <span className="field-icon">{fieldTypeIcons[type]}</span>
                <span>{fieldTypeLabels[type]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 字段列表 */}
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.75rem' }}>
            已添加字段 ({schema.fields.length})
          </h3>
          
          {schema.fields.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
              暂无字段，请添加
            </div>
          ) : (
            schema.fields.map((field) => (
              <div key={field.id} className="field-card">
                <div className="field-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="field-type-badge">
                      {fieldTypeLabels[field.type]}
                    </span>
                    <span
                      style={{
                        fontWeight: 500,
                        color: field.label ? '#111827' : '#9ca3af',
                      }}
                    >
                      {field.label || '未命名字段'}
                    </span>
                    {field.required && (
                      <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>*</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      className="btn-sm btn-secondary"
                      onClick={() => toggleExpand(field.id)}
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                    >
                      {expandedFieldId === field.id ? '收起' : '展开'}
                    </button>
                    <button
                      className="btn-sm btn-danger"
                      onClick={() => removeField(field.id)}
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                    >
                      删除
                    </button>
                  </div>
                </div>

                {expandedFieldId === field.id && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <div className="field-form-group">
                      <label>字段标签 (label)</label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                        placeholder="请输入字段标签"
                      />
                    </div>

                    <div className="field-form-group">
                      <label>字段名称 (name)</label>
                      <input
                        type="text"
                        value={field.name}
                        onChange={(e) =>
                          updateField(field.id, {
                            name: e.target.value.replace(/\s/g, '_'),
                          })
                        }
                        placeholder="请输入字段名称（英文）"
                      />
                    </div>

                    <div className="field-form-group">
                      <label>占位符 (placeholder)</label>
                      <input
                        type="text"
                        value={field.placeholder || ''}
                        onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                        placeholder="请输入占位符"
                      />
                    </div>

                    <div className="field-form-group checkbox-group">
                      <input
                        type="checkbox"
                        id={`required-${field.id}`}
                        checked={field.required}
                        onChange={(e) => updateField(field.id, { required: e.target.checked })}
                      />
                      <label htmlFor={`required-${field.id}`}>必填字段</label>
                    </div>

                    <div className="field-form-group checkbox-group">
                      <input
                        type="checkbox"
                        id={`readonly-${field.id}`}
                        checked={field.readonly || false}
                        onChange={(e) => updateField(field.id, { readonly: e.target.checked })}
                      />
                      <label htmlFor={`readonly-${field.id}`}>只读字段</label>
                    </div>

                    {/* 默认值配置 */}
                    {field.type === 'text' && (
                      <div className="field-form-group">
                        <label>默认值</label>
                        <input
                          type="text"
                          value={field.defaultValue}
                          onChange={(e) => updateField(field.id, { defaultValue: e.target.value })}
                          placeholder="请输入默认值"
                        />
                      </div>
                    )}

                    {field.type === 'number' && (
                      <>
                        <div className="field-form-group">
                          <label>默认值</label>
                          <input
                            type="number"
                            value={field.defaultValue}
                            onChange={(e) =>
                              updateField(field.id, {
                                defaultValue: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="请输入默认值"
                          />
                        </div>
                        <div className="field-form-group">
                          <label>最小值 (min)</label>
                          <input
                            type="number"
                            value={field.min ?? ''}
                            onChange={(e) =>
                              updateField(field.id, {
                                min: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            placeholder="可选"
                          />
                        </div>
                        <div className="field-form-group">
                          <label>最大值 (max)</label>
                          <input
                            type="number"
                            value={field.max ?? ''}
                            onChange={(e) =>
                              updateField(field.id, {
                                max: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            placeholder="可选"
                          />
                        </div>
                        <div className="field-form-group">
                          <label>步长 (step)</label>
                          <input
                            type="number"
                            value={field.step ?? ''}
                            onChange={(e) =>
                              updateField(field.id, {
                                step: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            placeholder="可选"
                          />
                        </div>
                      </>
                    )}

                    {field.type === 'select' && (
                      <div className="field-form-group">
                        <label>选项配置</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {field.options.map((option, index) => (
                            <div key={index} style={{ display: 'flex', gap: '0.5rem' }}>
                              <input
                                type="text"
                                value={option.label}
                                onChange={(e) =>
                                  updateSelectOption(field.id, index, { label: e.target.value })
                                }
                                placeholder="显示文字"
                                style={{ flex: 1 }}
                              />
                              <input
                                type="text"
                                value={String(option.value)}
                                onChange={(e) =>
                                  updateSelectOption(field.id, index, { value: e.target.value })
                                }
                                placeholder="值"
                                style={{ flex: 1 }}
                              />
                              {field.options.length > 1 && (
                                <button
                                  className="btn-sm btn-danger"
                                  onClick={() => removeSelectOption(field.id, index)}
                                  style={{ padding: '0.25rem 0.5rem' }}
                                >
                                  删除
                                </button>
                              )}
                            </div>
                          ))}
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => addSelectOption(field.id)}
                          >
                            + 添加选项
                          </button>
                        </div>
                        <div className="field-form-group" style={{ marginTop: '0.75rem' }}>
                          <label>默认值（选项值）</label>
                          <select
                            value={String(field.defaultValue)}
                            onChange={(e) => updateField(field.id, { defaultValue: e.target.value })}
                          >
                            <option value="">请选择</option>
                            {field.options.map((option, index) => (
                              <option key={index} value={String(option.value)}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {field.type === 'date' && (
                      <>
                        <div className="field-form-group">
                          <label>默认值</label>
                          <input
                            type="date"
                            value={field.defaultValue}
                            onChange={(e) => updateField(field.id, { defaultValue: e.target.value })}
                          />
                        </div>
                        <div className="field-form-group">
                          <label>最小日期</label>
                          <input
                            type="date"
                            value={field.minDate || ''}
                            onChange={(e) => updateField(field.id, { minDate: e.target.value })}
                          />
                        </div>
                        <div className="field-form-group">
                          <label>最大日期</label>
                          <input
                            type="date"
                            value={field.maxDate || ''}
                            onChange={(e) => updateField(field.id, { maxDate: e.target.value })}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default FieldConfigPanel;
