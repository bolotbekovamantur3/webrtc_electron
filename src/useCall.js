import { useCallback, useEffect, useRef, useState } from 'react';

const SIGNALING_URL = 'wss://inai-col3.fishrungames.com/signaling/';
const RTC_CONFIG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const IDLE_STATUS = 'Нажмите «Подключиться»';

export function useCall() {
  const [status, setStatus] = useState(IDLE_STATUS);
  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  // Объекты с побочными эффектами держим в ref, а не в state.
  const wsRef = useRef(null);
  const pcRef = useRef(null);
  const streamRef = useRef(null);
  const pendingRef = useRef([]); // ICE-кандидаты, пришедшие до setRemoteDescription

  const send = (msg) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  };

  const closePeer = () => {
    const pc = pcRef.current;
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      pcRef.current = null;
    }
    pendingRef.current = [];
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const flushCandidates = async () => {
    const pc = pcRef.current;
    if (!pc) return;
    for (const c of pendingRef.current) {
      try {
        await pc.addIceCandidate(c);
      } catch (e) {
        console.warn(e);
      }
    }
    pendingRef.current = [];
  };

  const createPeer = () => {
    closePeer();
    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcRef.current = pc;

    streamRef.current.getTracks().forEach((t) => pc.addTrack(t, streamRef.current));

    pc.onicecandidate = (e) => {
      if (e.candidate) send({ type: 'candidate', candidate: e.candidate });
    };

    pc.ontrack = (e) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0];
    };

    pc.onconnectionstatechange = () => {
      switch (pc.connectionState) {
        case 'connecting':
          setStatus('Соединяемся...');
          break;
        case 'connected':
          setStatus('Соединено ✔');
          break;
        case 'disconnected':
          setStatus('Связь потеряна...');
          break;
        case 'failed':
          setStatus('Не удалось установить соединение');
          break;
        default:
      }
    };
    return pc;
  };

  const startCall = async () => {
    setStatus('Собеседник найден, звоним...');
    const pc = createPeer();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    send({ type: 'offer', sdp: pc.localDescription });
  };

  const handleOffer = async (sdp) => {
    setStatus('Входящий звонок...');
    const pc = createPeer();
    await pc.setRemoteDescription(sdp);
    await flushCandidates();
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    send({ type: 'answer', sdp: pc.localDescription });
  };

  const onSignal = async (event) => {
    let text = event.data;
    if (text instanceof Blob) text = await text.text();
    let msg;
    try {
      msg = JSON.parse(text);
    } catch {
      return;
    }

    try {
      switch (msg.type) {
        case 'hello':
          // Кто-то подключился после нас — мы звоним первыми.
          await startCall();
          break;
        case 'offer':
          await handleOffer(msg.sdp);
          break;
        case 'answer':
          if (pcRef.current) {
            await pcRef.current.setRemoteDescription(msg.sdp);
            await flushCandidates();
          }
          break;
        case 'candidate': {
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(msg.candidate);
          } else {
            pendingRef.current.push(msg.candidate);
          }
          break;
        }
        case 'peer-left':
          closePeer();
          setStatus('Собеседник вышел. Ожидаем нового...');
          break;
        default:
      }
    } catch (e) {
      console.warn('Signaling error:', e);
    }
  };

  // Полностью освобождает ресурсы: сокет, peer, камеру и микрофон.
  const teardown = () => {
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      ws.close();
    }
    closePeer();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    setJoined(false);
    setMicOn(true);
    setCamOn(true);
  };

  const join = useCallback(async () => {
    if (wsRef.current) return;
    setStatus('Запрашиваем камеру и микрофон...');
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
    } catch (e) {
      setStatus('Нет доступа к камере/микрофону: ' + e.message);
      return;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = streamRef.current;

    setJoined(true);
    setStatus('Подключаемся к серверу...');
    const ws = new WebSocket(SIGNALING_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('Ожидаем собеседника...');
      send({ type: 'hello' }); // сообщаем второму (если он уже тут), что мы подключились
    };
    ws.onmessage = onSignal;
    ws.onerror = () => setStatus('Ошибка соединения с сервером');
    ws.onclose = () => {
      // Сюда попадаем и если нас вытеснил третий участник.
      teardown();
      setStatus('Соединение с сервером закрыто (возможно, подключился третий участник)');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hangup = useCallback(() => {
    teardown();
    setStatus('Звонок завершён');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMic = () => {
    const tracks = streamRef.current?.getAudioTracks() ?? [];
    if (!tracks.length) return;
    const next = !tracks[0].enabled;
    tracks.forEach((t) => (t.enabled = next));
    setMicOn(next);
  };

  const toggleCam = () => {
    const tracks = streamRef.current?.getVideoTracks() ?? [];
    if (!tracks.length) return;
    const next = !tracks[0].enabled;
    tracks.forEach((t) => (t.enabled = next));
    setCamOn(next);
  };

  // Cleanup при размонтировании компонента.
  useEffect(() => teardown, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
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
  };
}
