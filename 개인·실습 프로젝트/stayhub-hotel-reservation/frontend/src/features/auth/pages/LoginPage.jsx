import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import AuthFormShell from '../components/AuthFormShell.jsx';
import FormMessage from '../components/FormMessage.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(values);
      navigate(location.state?.from || '/account', { replace: true });
    } catch (requestError) {
      setError(requestError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormShell eyebrow="WELCOME BACK" title="다시 만나 반가워요" description="StayHub 계정으로 로그인해 API 인증 흐름을 확인하세요." footer={<>아직 계정이 없나요? <Link to="/signup">회원가입</Link></>}>
      <form className="auth-form" onSubmit={handleSubmit}>
        <FormMessage message={error?.message} errors={error?.errors} />
        <label><span>이메일</span><div className="input-wrap"><Mail size={18} /><input type="email" autoComplete="email" required placeholder="student@example.com" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} /></div></label>
        <label><span>비밀번호</span><div className="input-wrap"><LockKeyhole size={18} /><input type="password" autoComplete="current-password" required placeholder="8자 이상 입력" value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} /></div></label>
        <button className="submit-button" type="submit" disabled={isSubmitting}>{isSubmitting ? '로그인 확인 중…' : <>로그인 <ArrowRight size={18} /></>}</button>
      </form>
    </AuthFormShell>
  );
}
