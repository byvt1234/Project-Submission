import { Activity, ArrowRight, CheckCircle2, Database, KeyRound, MapPin, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { API_BASE_URL, apiFetch } from '../../../lib/api.js';

export default function HomePage() {
  const [status, setStatus] = useState({ state: 'loading', message: '서버 확인 중…', time: null });

  const checkServer = async () => {
    setStatus({ state: 'loading', message: '서버 확인 중…', time: null });
    try {
      const result = await apiFetch('/health');
      setStatus({ state: 'online', message: result.message, time: result.data.timestamp });
    } catch (error) {
      setStatus({ state: 'offline', message: error.message, time: null });
    }
  };

  useEffect(() => { checkServer(); }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><MapPin size={15} /> STAYHUB · KOREA</p>
          <h1>좋은 여행은<br /><em>좋은 머무름</em>에서.</h1>
          <p className="hero-description">
            취향과 일정에 맞는 호텔을 한곳에서 찾고 예약하세요.
            지금은 회원 API를 직접 확인할 수 있는 개발 단계입니다.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" to="/signup">테스트 계정 만들기 <ArrowRight size={18} /></Link>
            <Link className="text-link" to="/login">이미 계정이 있어요</Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="sun-disc" />
          <div className="hotel-building building-back">
            <i /><i /><i /><i /><i /><i />
          </div>
          <div className="hotel-building building-front">
            <i /><i /><i /><i /><i /><i /><i /><i />
            <span className="hotel-door" />
          </div>
          <div className="ground-line" />
          <p>SEOUL · 37.5665° N</p>
        </div>
      </section>

      <section className="status-section">
        <div className="section-heading">
          <div><p className="eyebrow">DEVELOPMENT CONSOLE</p><h2>백엔드 연결 상태</h2></div>
          <button className="secondary-button" type="button" onClick={checkServer} disabled={status.state === 'loading'}>
            <Activity size={17} /> 다시 확인
          </button>
        </div>
        <div className={`server-card ${status.state}`}>
          <div className="status-icon"><Database size={24} /></div>
          <div className="status-copy">
            <span className="status-label"><i /> {status.state === 'online' ? 'ONLINE' : status.state === 'offline' ? 'OFFLINE' : 'CHECKING'}</span>
            <h3>{status.message}</h3>
            <code>{API_BASE_URL}/health</code>
          </div>
          {status.state === 'online' && <CheckCircle2 className="status-check" size={30} />}
        </div>
        <div className="test-grid">
          <article><span>01</span><KeyRound size={22} /><h3>회원가입</h3><p>입력값 검증과 bcrypt 암호화를 확인합니다.</p><Link to="/signup">테스트하기 <ArrowRight size={15} /></Link></article>
          <article><span>02</span><Search size={22} /><h3>로그인</h3><p>계정 확인과 JWT 발급 결과를 확인합니다.</p><Link to="/login">테스트하기 <ArrowRight size={15} /></Link></article>
          <article><span>03</span><UserRoundIcon /><h3>인증 조회</h3><p>Bearer 토큰으로 현재 사용자 정보를 조회합니다.</p><Link to="/account">테스트하기 <ArrowRight size={15} /></Link></article>
        </div>
      </section>
    </>
  );
}

function UserRoundIcon() {
  return <KeyRound size={22} />;
}
