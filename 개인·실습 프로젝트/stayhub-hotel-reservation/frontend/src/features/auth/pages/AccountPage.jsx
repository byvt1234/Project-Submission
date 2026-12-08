import { CheckCircle2, KeyRound, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react';

import { useAuth } from '../hooks/useAuth.js';

export default function AccountPage() {
  const { user, token } = useAuth();
  const maskedToken = `${token.slice(0, 22)}••••••••••••${token.slice(-12)}`;

  return (
    <section className="account-page">
      <div className="account-heading">
        <p className="eyebrow">AUTHENTICATED SESSION</p>
        <h1>인증이 완료됐습니다.</h1>
        <p>JWT Bearer 토큰으로 <code>GET /api/auth/me</code> 요청에 성공했습니다.</p>
      </div>
      <div className="account-layout">
        <article className="profile-card">
          <div className="profile-top"><div className="avatar">{user.name.slice(0, 1)}</div><div><span className="verified"><CheckCircle2 size={14} /> VERIFIED</span><h2>{user.name}</h2><p>{user.role === 'admin' ? '관리자' : '일반 회원'}</p></div></div>
          <dl>
            <div><dt><Mail size={17} /> 이메일</dt><dd>{user.email}</dd></div>
            <div><dt><Phone size={17} /> 전화번호</dt><dd>{user.phone || '등록하지 않음'}</dd></div>
            <div><dt><UserRound size={17} /> 사용자 ID</dt><dd className="mono">{user.id}</dd></div>
          </dl>
        </article>
        <div className="auth-details">
          <article className="token-card"><div className="card-title"><KeyRound size={20} /><div><h3>Access Token</h3><p>브라우저에 안전하게 보관된 현재 JWT</p></div></div><code>{maskedToken}</code><p className="security-note"><ShieldCheck size={16} /> 전체 토큰은 화면에 노출하지 않습니다.</p></article>
          <article className="flow-card"><h3>확인된 인증 흐름</h3><ol><li className="done"><span>1</span> 로그인 정보 전송 <CheckCircle2 size={17} /></li><li className="done"><span>2</span> JWT 발급 및 저장 <CheckCircle2 size={17} /></li><li className="done"><span>3</span> Bearer 토큰 인증 <CheckCircle2 size={17} /></li><li className="done"><span>4</span> 사용자 정보 조회 <CheckCircle2 size={17} /></li></ol></article>
        </div>
      </div>
    </section>
  );
}
