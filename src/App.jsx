import { useCall } from './useCall.js';

const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const MicIcon = ({ off }) => (
  <Icon>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    {off && <path d="M4 4l16 16" />}
  </Icon>
);

const CamIcon = ({ off }) => (
  <Icon>
    <rect x="3" y="6" width="12" height="12" rx="2" />
    <path d="M15 10l6-3v10l-6-3" />
    {off && <path d="M4 4l16 16" />}
  </Icon>
);

const PhoneIcon = () => (
  <Icon>
    <path d="M4 15c4-4 12-4 16 0l-2 3-3-1.5v-2a9 9 0 0 0-6 0v2L6 18z" />
  </Icon>
);

export default function App() {
  const {
    status,
    joined,
    micOn,
    camOn,
    localVideoRef,
    remoteVideoRef,
    join,
    hangup,
    toggleMic,
    toggleCam,
  } = useCall();

  return (
    <div className="room">
      <video ref={remoteVideoRef} className="remote" autoPlay playsInline />

      <header className="topbar">
        <span className="brand">Видеозвонок</span>
        <span className="pill">
          <i className={joined ? 'dot live' : 'dot'} />
          {status}
        </span>
      </header>

      <video
        ref={localVideoRef}
        className={joined ? 'local' : 'local hidden'}
        autoPlay
        playsInline
        muted
      />

      {!joined && (
        <div className="lobby">
          <h1>Звонок 1 на 1</h1>
          <p>Разрешите доступ к камере и микрофону, затем дождитесь собеседника.</p>
          <button className="start" onClick={join}>
            Подключиться
          </button>
        </div>
      )}

      {joined && (
        <nav className="dock">
          <button
            className={micOn ? 'round' : 'round muted'}
            onClick={toggleMic}
            title={micOn ? 'Выключить микрофон' : 'Включить микрофон'}
          >
            <MicIcon off={!micOn} />
          </button>
          <button className="round end" onClick={hangup} title="Завершить">
            <PhoneIcon />
          </button>
          <button
            className={camOn ? 'round' : 'round muted'}
            onClick={toggleCam}
            title={camOn ? 'Выключить камеру' : 'Включить камеру'}
          >
            <CamIcon off={!camOn} />
          </button>
        </nav>
      )}
    </div>
  );
}
