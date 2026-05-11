import { useState, useCallback, useEffect } from 'react';
import { FormSchema, ValidationResult, ExecutionResult } from './types';
import { RuleExecutor } from './utils/ruleExecutor';
import FieldConfigPanel from './components/FieldConfigPanel';
import RuleConfigPanel from './components/RuleConfigPanel';
import FormPreviewPanel from './components/FormPreviewPanel';
import './App.css';

// 初始化表单值
function initializeFormValues(schema: FormSchema): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  schema.fields.forEach((field) => {
    values[field.name] = field.defaultValue;
  });
  return values;
}

// 示例 Schema
const initialSchema: FormSchema = {
  formId: 'demo-form',
  formName: '示例表单',
  fields: [
    {
      id: 'field-1',
      type: 'text',
      label: '姓名',
      name: 'name',
      required: true,
      placeholder: '请输入姓名',
      defaultValue: '',
    },
    {
      id: 'field-2',
      type: 'number',
      label: '年龄',
      name: 'age',
      required: false,
      placeholder: '请输入年龄',
      defaultValue: 0,
    },
    {
      id: 'field-3',
      type: 'select',
      label: '是否有工作经验',
      name: 'hasExperience',
      required: false,
      options: [
        { label: '无经验', value: 'no' },
        { label: '1年以内', value: '1' },
        { label: '1-3年', value: '3' },
        { label: '3年以上', value: 'more' },
      ],
      defaultValue: 'no',
    },
    {
      id: 'field-4',
      type: 'text',
      label: '工作单位',
      name: 'company',
      required: false,
      placeholder: '请输入工作单位',
      defaultValue: '',
    },
    {
      id: 'field-5',
      type: 'date',
      label: '开始日期',
      name: 'startDate',
      required: false,
      placeholder: '选择开始日期',
      defaultValue: '',
    },
    {
      id: 'field-6',
      type: 'date',
      label: '结束日期',
      name: 'endDate',
      required: false,
      placeholder: '选择结束日期',
      defaultValue: '',
    },
    {
      id: 'field-7',
      type: 'number',
      label: '数量',
      name: 'quantity',
      required: false,
      placeholder: '请输入数量',
      defaultValue: 0,
    },
    {
      id: 'field-8',
      type: 'number',
      label: '单价',
      name: 'price',
      required: false,
      placeholder: '请输入单价',
      defaultValue: 0,
    },
    {
      id: 'field-9',
      type: 'number',
      label: '总价',
      name: 'total',
      required: false,
      placeholder: '自动计算',
      defaultValue: 0,
      readonly: true,
    },
  ],
  rules: [
    {
      id: 'rule-1',
      type: 'visibility',
      name: '有工作经验时显示工作单位',
      description: '当"是否有工作经验"不等于"no"时，显示工作单位字段',
      enabled: true,
      condition: {
        operator: 'notEqual',
        field: 'hasExperience',
        value: 'no',
      },
      targetField: 'company',
    },
    {
      id: 'rule-2',
      type: 'validation',
      name: '结束日期必须晚于开始日期',
      description: '结束日期必须大于开始日期',
      enabled: true,
      condition: {
        operator: 'lessThanOrEqual',
        field: 'endDate',
        refField: 'startDate',
      },
      errorMessage: '结束日期必须晚于开始日期',
    },
    {
      id: 'rule-3',
      type: 'calculation',
      name: '计算总价',
      description: '总价 = 数量 * 单价',
      enabled: true,
      operation: 'multiply',
      fields: ['quantity', 'price'],
      targetField: 'total',
    },
  ],
};

function App() {
  const [formSchema, setFormSchema] = useState<FormSchema>(initialSchema);
  const [formValues, setFormValues] = useState<Record<string, unknown>>(() => {
    return initializeFormValues(initialSchema);
  });
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // 当 schema 变化时，重新初始化表单值并执行规则
  const handleSchemaChange = (newSchema: FormSchema) => {
    setFormSchema(newSchema);
    const newValues = initializeFormValues(newSchema);
    setFormValues(newValues);
    setSubmitted(false);
    // 立即用新的 schema 和 values 执行规则
    executeRulesWithSchema(newSchema, newValues);
  };

  // 执行所有规则（使用传入的 schema，不依赖 state）
  const executeRulesWithSchema = useCallback((schema: FormSchema, values: Record<string, unknown>) => {
    try {
      const result = RuleExecutor.execute(schema, values);
      setExecutionResult(result);
      setValidationResults(result.validationResults);
      setErrors([]);
      
      // 更新计算字段的值
      const newValues = { ...values };
      result.calculatedValues.forEach(({ field, value }) => {
        newValues[field] = value;
      });
      
      if (JSON.stringify(newValues) !== JSON.stringify(values)) {
        setFormValues(newValues);
      }
      
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '规则执行出错';
      setErrors([errorMessage]);
      return null;
    }
  }, []);

  // 处理表单值变化（使用当前 formSchema）
  const handleFieldChange = (name: string, value: unknown) => {
    const newValues = { ...formValues, [name]: value };
    setFormValues(newValues);
    setSubmitted(false);
    executeRulesWithSchema(formSchema, newValues);
  };

  // 提交表单
  const handleSubmit = () => {
    setSubmitted(true);
    const result = executeRulesWithSchema(formSchema, formValues);
    if (result) {
      console.log('表单提交结果:', result);
      setValidationResults(result.validationResults);
    }
  };

  // 页面首次加载时执行规则
  useEffect(() => {
    const initialValues = initializeFormValues(initialSchema);
    executeRulesWithSchema(initialSchema, initialValues);
  }, [executeRulesWithSchema]);

  // 导出 Schema
  const exportSchema = () => {
    const schemaJson = JSON.stringify(formSchema, null, 2);
    const blob = new Blob([schemaJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${formSchema.formName || 'form-schema'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 导入 Schema
  const importSchema = () => {
    try {
      const schema = JSON.parse(importJson) as FormSchema;
      // 简单验证
      if (!schema.fields || !Array.isArray(schema.fields)) {
        throw new Error('Schema 格式错误：缺少 fields 数组');
      }
      handleSchemaChange(schema);
      setShowImportModal(false);
      setImportJson('');
      setErrors([]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '导入失败：JSON 格式错误';
      setErrors([errorMessage]);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>可视化表单规则引擎</h1>
        <div className="header-actions">
          <button className="btn-secondary" onClick={() => setShowImportModal(true)}>
            导入 Schema
          </button>
          <button className="btn-primary" onClick={exportSchema}>
            导出 Schema
          </button>
        </div>
      </header>

      {/* 错误提示 */}
      {errors.length > 0 && (
        <div className="error-container">
          <h3>错误提示：</h3>
          <ul>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="main-content">
        {/* 左侧：字段配置区 */}
        <FieldConfigPanel
          schema={formSchema}
          onSchemaChange={handleSchemaChange}
        />

        {/* 中间：规则配置区 */}
        <RuleConfigPanel
          schema={formSchema}
          onSchemaChange={handleSchemaChange}
          executionResult={executionResult}
        />

        {/* 右侧：实时预览区 */}
        <FormPreviewPanel
          schema={formSchema}
          formValues={formValues}
          validationResults={validationResults}
          executionResult={executionResult}
          onFieldChange={handleFieldChange}
          onSubmit={handleSubmit}
          submitted={submitted}
        />
      </div>

      {/* 导入模态框 */}
      {showImportModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>导入 Schema</h2>
            <textarea
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder="请粘贴 JSON Schema 内容..."
              className="import-textarea"
            />
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => {
                  setShowImportModal(false);
                  setImportJson('');
                  setErrors([]);
                }}
              >
                取消
              </button>
              <button className="btn-primary" onClick={importSchema}>
                确认导入
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
