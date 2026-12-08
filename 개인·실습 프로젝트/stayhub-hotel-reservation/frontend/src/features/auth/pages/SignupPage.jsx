import { ArrowRight, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import AuthFormShell from '../components/AuthFormShell.jsx';
import FormMessage from '../components/FormMessage.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (field) => (event) => setValues({ ...values, [field]: event.target.value });
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const payload = { ...values };
      if (!payload.phone) delete payload.phone;
      await signup(payload);
      navigate('/account', { replace: true });
    } catch (requestError) {
      setError(requestError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormShell eyebrow="JOIN STAYHUB" title="여행을 시작해 볼까요?" description="계정을 만들면 로그인 토큰까지 자동으로 발급됩니다." footer={<>이미 계정이 있나요? <Link to="/login">로그인</Link></>}>
      <form className="auth-form" onSubmit={handleSubmit}>
        <FormMessage message={error?.message} errors={error?.errors} />
        <div className="field-row">
          <label><span>이름</span><div className="input-wrap"><UserRound size={18} /><input required placeholder="홍길동" value={values.name} onChange={update('name')} /></div></label>
          <label><span>전화번호 <small>선택</small></span><div className="input-wrap"><Phone size={18} /><input placeholder="010-0000-0000" value={values.phone} onChange={update('phone')} /></div></label>
        </div>
        <label><span>이메일</span><div className="input-wrap"><Mail size={18} /><input type="email" autoComplete="email" required placeholder="student@example.com" value={values.email} onChange={update('email')} /></div></label>
        <label><span>비밀번호</span><div className="input-wrap"><LockKeyhole size={18} /><input type="password" autoComplete="new-password" minLength="8" required placeholder="8자 이상 입력" value={values.password} onChange={update('password')} /></div></label>
        <button className="submit-button" type="submit" disabled={isSubmitting}>{isSubmitting ? '계정 생성 중…' : <>계정 만들기 <ArrowRight size={18} /></>}</button>
      </form>
    </AuthFormShell>
  );
}
