import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function FormMessage({ type = 'error', message, errors }) {
  if (!message) return null;
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div className={`form-message ${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div><strong>{message}</strong>{errors?.map((item) => <span key={`${item.field}-${item.message}`}>{item.message}</span>)}</div>
    </div>
  );
}
