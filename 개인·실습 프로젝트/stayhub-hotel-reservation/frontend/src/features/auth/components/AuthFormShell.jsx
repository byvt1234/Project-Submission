import { ArrowLeft, BedDouble } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthFormShell({ eyebrow, title, description, children, footer }) {
  return (
    <section className="auth-page">
      <div className="auth-aside">
        <Link className="back-link" to="/"><ArrowLeft size={17} /> 홈으로</Link>
        <div className="auth-aside-copy">
          <span className="brand-mark large"><BedDouble size={28} /></span>
          <p>“머무름이 좋아지면<br />여행 전체가 좋아집니다.”</p>
          <small>STAYHUB HOTEL COLLECTION</small>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-form-wrap">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="form-description">{description}</p>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
      </div>
    </section>
  );
}
