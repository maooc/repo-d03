import {
  FormSchema,
  ValidationResult,
  ExecutionResult,
  FormField,
  SelectField,
} from '../types';

interface FormPreviewPanelProps {
  schema: FormSchema;
  formValues: Record<string, unknown>;
  validationResults: ValidationResult[];
  executionResult: ExecutionResult | null;
  onFieldChange: (name: string, value: unknown) => void;
  onSubmit: () => void;
  submitted: boolean;
}

function FormPreviewPanel({
  schema,
  formValues,
  validationResults,
  executionResult,
  onFieldChange,
  onSubmit,
  submitted,
}: FormPreviewPanelProps) {
  // 检查字段是否可见
  const isFieldVisible = (fieldName: string) => {
    if (!executionResult) return true;
    return executionResult.visibleFields.includes(fieldName);
  };

  // 检查字段是否启用
  const isFieldEnabled = (fieldName: string) => {
    if (!executionResult) return true;
    return executionResult.enabledFields.includes(fieldName);
  };

  // 获取字段的错误信息（只有提交后才显示）
  const getFieldErrors = (fieldName: string) => {
    if (!submitted) return [];
    return validationResults.filter(
      (r) => !r.isValid && (r.field === fieldName || r.field === undefined)
    );
  };

  // 获取全局错误（不绑定特定字段的校验失败，只有提交后才显示）
  const getGlobalErrors = () => {
    if (!submitted) return [];
    return validationResults.filter((r) => !r.isValid && r.field === undefined);
  };

  // 渲染字段
  const renderField = (field: FormField) => {
    const isVisible = isFieldVisible(field.name);
    const isEnabled = isFieldEnabled(field.name);
    const isReadonly = field.readonly || false;
    const fieldErrors = getFieldErrors(field.name);
    const hasError = fieldErrors.length > 0;
    const value = formValues[field.name];

    if (!isVisible) {
      return (
        <div key={field.name} className="preview-field hidden">
          {/* 隐藏的字段 */}
        </div>
      );
    }

    const commonInputProps = {
      className: `preview-field-input ${hasError ? 'error' : ''}`,
      disabled: !isEnabled || isReadonly,
      placeholder: field.placeholder || '',
    };

    return (
      <div key={field.name} className="preview-field">
        <label className="preview-field-label">
          <span>{field.label}</span>
          {field.required && <span className="required">*</span>}
        </label>

        {field.type === 'text' && (
          <input
            type="text"
            {...commonInputProps}
            value={(value as string) || ''}
            onChange={(e) => onFieldChange(field.name, e.target.value)}
          />
        )}

        {field.type === 'number' && (
          <input
            type="number"
            {...commonInputProps}
            value={(value as number) ?? ''}
            onChange={(e) =>
              onFieldChange(
                field.name,
                e.target.value === '' ? 0 : Number(e.target.value)
              )
            }
            min={field.min}
            max={field.max}
            step={field.step}
          />
        )}

        {field.type === 'select' && (
          <select
            {...commonInputProps}
            value={String(value || '')}
            onChange={(e) => onFieldChange(field.name, e.target.value)}
          >
            <option value="">{field.placeholder || '请选择'}</option>
            {(field as SelectField).options.map((option, index) => (
              <option key={index} value={String(option.value)}>
                {option.label}
              </option>
            ))}
          </select>
        )}

        {field.type === 'date' && (
          <input
            type="date"
            {...commonInputProps}
            value={(value as string) || ''}
            onChange={(e) => onFieldChange(field.name, e.target.value)}
            min={(field as { minDate?: string }).minDate}
            max={(field as { maxDate?: string }).maxDate}
          />
        )}

        {hasError &&
          fieldErrors.map((error, index) => (
            <div key={index} className="preview-field-error">
              ⚠️ {error.errorMessage || `${error.ruleName} 校验失败`}
            </div>
          ))}
      </div>
    );
  };

  const globalErrors = getGlobalErrors();

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>实时表单预览</h2>
      </div>
      <div className="panel-content">
        {/* 表单信息 */}
        <div
          style={{
            padding: '1rem',
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            marginBottom: '1.5rem',
          }}
        >
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#111827', marginBottom: '0.25rem' }}>
            {schema.formName}
          </h3>
          {schema.description && (
            <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>{schema.description}</p>
          )}
          <div
            style={{
              display: 'flex',
              gap: '1rem',
              marginTop: '0.75rem',
              fontSize: '0.75rem',
              color: '#6b7280',
            }}
          >
            <span>字段数: {schema.fields.length}</span>
            <span>规则数: {schema.rules.length}</span>
          </div>
        </div>

        {/* 执行状态 */}
        {executionResult && (
          <div
            className={`rules-execution-status ${executionResult.errors.length > 0 ? 'error' : 'success'}`}
          >
            {executionResult.errors.length > 0 ? (
              <>
                <strong>⚠️ 规则执行出错:</strong>
                <ul style={{ margin: '0.5rem 0 0 1.5rem' }}>
                  {executionResult.errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <strong>✅ 规则执行正常</strong>
                <div style={{ marginTop: '0.25rem', fontSize: '0.75rem' }}>
                  可见字段: {executionResult.visibleFields.length} |
                  隐藏字段: {executionResult.hiddenFields.length} |
                  计算字段: {executionResult.calculatedValues.length}
                </div>
              </>
            )}
          </div>
        )}

        {/* 全局错误 */}
        {globalErrors.length > 0 && (
          <div
            style={{
              padding: '0.75rem',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '6px',
              marginBottom: '1rem',
              color: '#991b1b',
            }}
          >
            <strong>表单校验错误:</strong>
            <ul style={{ margin: '0.5rem 0 0 1.5rem' }}>
              {globalErrors.map((error, index) => (
                <li key={index}>{error.errorMessage || `${error.ruleName} 校验失败`}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 表单 */}
        <form
          className="preview-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {schema.fields.map((field) => renderField(field))}

          <div className="preview-actions">
            <button
              type="submit"
              className="btn-primary"
              style={{ padding: '0.75rem 1.5rem' }}
            >
              提交表单
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '0.75rem 1.5rem' }}
              onClick={() => {
                // 重置表单值到默认值
                schema.fields.forEach((field) => {
                  onFieldChange(field.name, field.defaultValue);
                });
              }}
            >
              重置
            </button>
          </div>
        </form>

        {/* 校验结果（只有提交后才显示） */}
        {submitted && validationResults.length > 0 && (
          <div className="validation-results">
            <h3>
              校验结果:
              <span
                style={{
                  color: validationResults.every((r) => r.isValid) ? '#059669' : '#dc2626',
                  marginLeft: '0.5rem',
                }}
              >
                {validationResults.every((r) => r.isValid) ? '全部通过' : '存在错误'}
              </span>
            </h3>

            {validationResults.map((result, index) => (
              <div
                key={index}
                className={`validation-item ${result.isValid ? 'valid' : 'invalid'}`}
              >
                <span className="validation-icon">
                  {result.isValid ? '✅' : '❌'}
                </span>
                <div>
                  <div style={{ fontWeight: 500 }}>
                    {result.ruleName}
                    {result.field && (
                      <span style={{ fontWeight: 400, color: '#6b7280', marginLeft: '0.5rem' }}>
                        (字段: {result.field})
                      </span>
                    )}
                  </div>
                  {!result.isValid && result.errorMessage && (
                    <div style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                      {result.errorMessage}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 调试信息 */}
        {executionResult && executionResult.calculatedValues.length > 0 && (
          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid #e5e7eb',
            }}
          >
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#374151' }}>
              计算结果
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '0.75rem',
              }}
            >
              {executionResult.calculatedValues.map((calc, index) => (
                <div
                  key={index}
                  style={{
                    padding: '0.75rem',
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#15803d', marginBottom: '0.25rem' }}>
                    {calc.field}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#166534' }}>
                    {calc.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 当前值显示 */}
        <div
          style={{
            marginTop: '1.5rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid #e5e7eb',
          }}
        >
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#374151' }}>
            当前表单值
          </h3>
          <pre
            style={{
              padding: '1rem',
              backgroundColor: '#f8fafc',
              borderRadius: '6px',
              fontSize: '0.75rem',
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {JSON.stringify(formValues, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

export default FormPreviewPanel;
