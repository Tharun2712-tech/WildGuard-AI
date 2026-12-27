import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileImage,
  Image as ImageIcon,
  MapPin,
  Monitor,
  Play,
  RotateCcw,
  SlidersHorizontal,
  StopCircle,
  Target,
  Upload,
  Video,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import Land from '../components/motion/Land';
import Count from '../components/motion/Count';
import { useToast } from '../components/motion/Toast';
import './Detect.css';

const MODES = [
  { id: 'image', label: 'Image', icon: FileImage, hint: 'JPG · PNG · WEBP · BMP' },
  { id: 'video', label: 'Video', icon: Video, hint: 'MP4 · AVI · MOV · MKV · WEBM' },
  { id: 'webcam', label: 'Webcam', icon: Monitor, hint: 'USB or built-in camera' },
  { id: 'stream', label: 'Live Stream', icon: Wifi, hint: 'RTSP · HTTPS · HLS' },
];

const LOCATIONS = [
  'Agricultural Buffer Zone A', 'Agricultural Buffer Zone B', 'Agricultural Buffer Zone C',
  'Forest Perimeter North', 'Forest Perimeter South', 'Forest Perimeter East', 'Forest Perimeter West',
  'Village Boundary Sector 1', 'Village Boundary Sector 2', 'River Corridor Zone',
  'Waterbody Perimeter', 'Crop Field Block A', 'Crop Field Block B', 'Crop Field Block C',
  'Livestock Grazing Zone', 'Highway Buffer Zone', 'Eco-Sensitive Zone A', 'Eco-Sensitive Zone B',
  'Conservation Reserve Entry', 'Research Station Perimeter',
];

const CAMERAS = [
  'CAM-TRAP-01', 'CAM-TRAP-02', 'CAM-TRAP-03', 'CAM-TRAP-04', 'CAM-TRAP-05', 'CAM-TRAP-06',
  'WEBCAM-LOCAL', 'WEBCAM-USB-01', 'WEBCAM-USB-02',
  'CCTV-NORTH-01', 'CCTV-NORTH-02', 'CCTV-SOUTH-01', 'CCTV-SOUTH-02',
  'CCTV-EAST-01', 'CCTV-WEST-01', 'CCTV-GATE-01', 'CCTV-GATE-02',
  'DRONE-CAM-01', 'DRONE-CAM-02', 'IR-CAM-NIGHT-01', 'IR-CAM-NIGHT-02', 'PTZ-CAM-01', 'CUSTOM',
];

const fmtTimestamp = (timestamp) => {
  if (!timestamp) return 'Not recorded';
  try {
    return new Date(timestamp).toLocaleString();
  } catch {
    return 'Not recorded';
  }
};

export default function Detect() {
  const toast = useToast();
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState('image');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState('');

  const [streamUrl, setStreamUrl] = useState('');
  const [streamType, setStreamType] = useState('rtsp');

  const [confidence, setConfidence] = useState(0.35);
  const [location, setLocation] = useState('Agricultural Buffer Zone B');
  const [customLocation, setCustomLocation] = useState('');
  const [cameraId, setCameraId] = useState('CAM-TRAP-04');
  const [customCameraId, setCustomCameraId] = useState('');

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const effectiveLocation = location === 'custom' ? customLocation : location;
  const effectiveCameraId = cameraId === 'CUSTOM' ? customCameraId : cameraId;

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  }, []);

  useEffect(() => () => {
    stopWebcam();
  }, [stopWebcam]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
    if (videoPreview) URL.revokeObjectURL(videoPreview);
  }, [preview, videoPreview]);

  const clearInput = useCallback(() => {
    if (preview) URL.revokeObjectURL(preview);
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setFile(null);
    setPreview(null);
    setVideoPreview(null);
  }, [preview, videoPreview]);

  const resetDetection = useCallback(() => {
    clearInput();
    stopWebcam();
    setResult(null);
    setError('');
    setStreamUrl('');
  }, [clearInput, stopWebcam]);

  const switchMode = (nextMode) => {
    stopWebcam();
    clearInput();
    setResult(null);
    setError('');
    setMode(nextMode);
  };

  const pickFile = (selectedFile) => {
    if (!selectedFile) return;
    if (preview) URL.revokeObjectURL(preview);
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setFile(selectedFile);
    setResult(null);
    setError('');

    if (selectedFile.type.startsWith('image/')) {
      setPreview(URL.createObjectURL(selectedFile));
      setVideoPreview(null);
    } else {
      setVideoPreview(URL.createObjectURL(selectedFile));
      setPreview(null);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    if (droppedFile) pickFile(droppedFile);
  };

  const startWebcam = async () => {
    setCamError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);
      toast.info('Camera connected. Ready for frame detection.');
    } catch (cameraError) {
      const message = `Camera access denied: ${cameraError.message}`;
      setCamError(message);
      toast.error(message);
    }
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  };

  const runDetection = async () => {
    setLoading(true);
    setError('');
    toast.info('Detection started.');

    try {
      let uploadFile = file;

      if (mode === 'webcam') {
        const blob = await captureFrame();
        if (!blob) throw new Error('Could not capture a frame from the webcam.');
        uploadFile = new File([blob], `webcam_${Date.now()}.jpg`, { type: 'image/jpeg' });
      } else if (mode === 'stream') {
        const streamForm = new FormData();
        streamForm.append('stream_url', streamUrl.trim());
        streamForm.append('stream_type', streamType);
        const frame = await api.captureStreamFrame(streamForm);
        uploadFile = new File([frame], `stream_${Date.now()}.jpg`, { type: 'image/jpeg' });
      }

      if (!uploadFile) throw new Error('No input selected.');

      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('confidence_threshold', confidence);
      formData.append('location_tag', effectiveLocation);
      formData.append('camera_id', effectiveCameraId);

      const response = await api.detectWildlife(formData);
      setResult(response);
      toast.success(
        response.total_detections
          ? `Detection completed: ${response.total_detections} species identified.`
          : 'Detection completed. No wildlife detected.',
      );

      if (response.risk_level === 'HIGH') {
        toast.warning('High-risk species identified.');
      }
    } catch (runError) {
      const message = runError?.response?.data?.detail
        || runError?.message
        || 'Inference failed. Check that the backend is running.';
      setError(message);
      toast.error(`Detection failed: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  const acceptString = mode === 'video'
    ? 'video/mp4,video/webm,video/avi,video/quicktime,video/x-msvideo,video/x-matroska'
    : 'image/jpeg,image/png,image/webp,image/bmp';

  const canRun = !loading && (
    (mode === 'image' && !!file)
    || (mode === 'video' && !!file)
    || (mode === 'webcam' && camActive)
    || (mode === 'stream' && !!streamUrl.trim())
  );

  return (
    <div className="wg-detect">
      <Land index={0} className="wg-detect__header">
        <div>
          <div className="wg-detect__eyebrow">
            <Target size={13} />
            Inference workspace
          </div>
          <h1>Wildlife Detection</h1>
          <p>Multi-animal species identification and risk assessment</p>
        </div>
        <div className="wg-detect__status">
          <span />
          Detection service ready
        </div>
      </Land>

      <Land index={1} className="wg-detect__modes" aria-label="Detection mode">
        {MODES.map(({ id, label, icon: Icon, hint }) => (
          <button
            type="button"
            key={id}
            className={mode === id ? 'is-active' : ''}
            aria-pressed={mode === id}
            title={hint}
            onClick={() => switchMode(id)}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}
      </Land>

      <div className="wg-detect__grid">
        <Land index={2} className="wg-detect__panel wg-detect__settings">
          <PanelHeader icon={SlidersHorizontal} title="Scan Parameters" />
          <div className="wg-detect__settings-body">
            <div className="wg-detect__field">
              <div className="wg-detect__label-row">
                <label htmlFor="confidence">Confidence threshold</label>
                <strong>{Math.round(confidence * 100)}%</strong>
              </div>
              <input
                id="confidence"
                type="range"
                min="0.10"
                max="0.90"
                step="0.05"
                value={confidence}
                onChange={(event) => setConfidence(parseFloat(event.target.value))}
              />
              <div className="wg-detect__range-labels"><span>10%</span><span>90%</span></div>
            </div>

            <SelectField
              icon={MapPin}
              label="Monitoring zone"
              value={location}
              onChange={setLocation}
              options={LOCATIONS}
              customValue="custom"
              customLabel="Custom location"
            />
            {location === 'custom' && (
              <TextField
                label="Custom location"
                value={customLocation}
                onChange={setCustomLocation}
                placeholder="Enter monitoring zone"
              />
            )}

            <SelectField
              icon={Camera}
              label="Camera / device"
              value={cameraId}
              onChange={setCameraId}
              options={CAMERAS}
              customValue="CUSTOM"
              customLabel="Custom camera ID"
            />
            {cameraId === 'CUSTOM' && (
              <TextField
                label="Custom camera ID"
                value={customCameraId}
                onChange={setCustomCameraId}
                placeholder="Camera identifier"
              />
            )}

            <div className="wg-detect__actions">
              <button
                type="button"
                className="wg-detect__run"
                onClick={runDetection}
                disabled={!canRun}
              >
                {loading ? (
                  <><span className="wg-detect__spinner" /> Processing</>
                ) : (
                  <><Zap size={15} /> Run detection</>
                )}
              </button>
              <button type="button" className="wg-detect__reset" onClick={resetDetection}>
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          </div>
        </Land>

        <Land index={3} className="wg-detect__panel wg-detect__input">
          <PanelHeader
            icon={MODES.find((item) => item.id === mode)?.icon ?? ImageIcon}
            title={`${MODES.find((item) => item.id === mode)?.label ?? 'Image'} Input`}
          />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              className="wg-detect__input-body"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
            >
              {(mode === 'image' || mode === 'video') && (
                <MediaInput
                  mode={mode}
                  file={file}
                  preview={mode === 'image' ? preview : videoPreview}
                  acceptString={acceptString}
                  fileRef={fileRef}
                  dragging={dragging}
                  setDragging={setDragging}
                  onDrop={handleDrop}
                  onPick={pickFile}
                  onClear={clearInput}
                />
              )}

              {mode === 'webcam' && (
                <WebcamInput
                  videoRef={videoRef}
                  canvasRef={canvasRef}
                  active={camActive}
                  error={camError}
                  onStart={startWebcam}
                  onStop={stopWebcam}
                />
              )}

              {mode === 'stream' && (
                <StreamInput
                  streamType={streamType}
                  setStreamType={setStreamType}
                  streamUrl={streamUrl}
                  setStreamUrl={setStreamUrl}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </Land>

        <Land index={4} className="wg-detect__panel wg-detect__results">
          <PanelHeader
            icon={CheckCircle2}
            title="Detection Results"
            action={result ? `Event #${result.event_id}` : null}
          />
          <ResultsPanel
            loading={loading}
            error={error}
            result={result}
            confidence={confidence}
            effectiveLocation={effectiveLocation}
            effectiveCameraId={effectiveCameraId}
          />
        </Land>
      </div>
    </div>
  );
}

function PanelHeader({ icon: Icon, title, action }) {
  return (
    <div className="wg-detect__panel-header">
      <div>
        <span><Icon size={15} /></span>
        <h2>{title}</h2>
      </div>
      {action && <small>{action}</small>}
    </div>
  );
}

function SelectField({ icon: Icon, label, value, onChange, options, customValue, customLabel }) {
  return (
    <div className="wg-detect__field">
      <label><Icon size={12} /> {label}</label>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
        <option value={customValue}>{customLabel}</option>
      </select>
    </div>
  );
}

function TextField({ label, value, onChange, placeholder }) {
  return (
    <div className="wg-detect__field">
      <label>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function MediaInput({
  mode,
  file,
  preview,
  acceptString,
  fileRef,
  dragging,
  setDragging,
  onDrop,
  onPick,
  onClear,
}) {
  const isVideo = mode === 'video';
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept={acceptString}
        hidden
        onChange={(event) => onPick(event.target.files?.[0])}
      />
      {preview ? (
        <div className="wg-detect__preview">
          {isVideo ? (
            <video src={preview} controls />
          ) : (
            <img src={preview} alt="Selected detection input" />
          )}
          <button type="button" className="wg-detect__preview-close" onClick={onClear} aria-label="Remove selected file">
            <X size={15} />
          </button>
          <div className="wg-detect__preview-footer">
            <span>{file?.name}</span>
            <button type="button" onClick={() => fileRef.current?.click()}>
              Replace
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={`wg-detect__dropzone ${dragging ? 'is-dragging' : ''}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <span className="wg-detect__dropzone-icon">
            {isVideo ? <Video size={25} /> : <Upload size={25} />}
          </span>
          <strong>Drop {isVideo ? 'video' : 'image'} here</strong>
          <span>or click to browse</span>
          <div>
            {(isVideo ? ['MP4', 'AVI', 'MOV', 'MKV', 'WEBM'] : ['JPG', 'PNG', 'WEBP', 'BMP']).map((type) => (
              <b key={type}>{type}</b>
            ))}
          </div>
        </button>
      )}
    </>
  );
}

function WebcamInput({ videoRef, canvasRef, active, error, onStart, onStop }) {
  return (
    <div className="wg-detect__webcam">
      <canvas ref={canvasRef} hidden />
      <div className="wg-detect__webcam-feed">
        {active ? (
          <>
            <video ref={videoRef} autoPlay playsInline muted />
            <span className="wg-detect__live-badge"><i /> LIVE</span>
          </>
        ) : (
          <div className="wg-detect__webcam-empty">
            <Monitor size={28} />
            <strong>Camera stopped</strong>
            <span>Start the camera to capture a detection frame</span>
          </div>
        )}
      </div>
      {error && <div className="wg-detect__inline-error"><AlertTriangle size={14} /> {error}</div>}
      <div className="wg-detect__webcam-actions">
        {active ? (
          <button type="button" onClick={onStop}><StopCircle size={14} /> Stop camera</button>
        ) : (
          <button type="button" onClick={onStart}><Play size={14} /> Start camera</button>
        )}
      </div>
    </div>
  );
}

function StreamInput({ streamType, setStreamType, streamUrl, setStreamUrl }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    setPreviewUrl(null);
    setPreviewError('');
  }, [streamType, streamUrl]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const capturePreview = async () => {
    setPreviewLoading(true);
    setPreviewError('');
    try {
      const formData = new FormData();
      formData.append('stream_url', streamUrl.trim());
      formData.append('stream_type', streamType);
      const frame = await api.captureStreamFrame(formData);
      setPreviewUrl(URL.createObjectURL(frame));
    } catch (captureError) {
      const message = captureError?.response?.data?.detail
        || captureError?.message
        || 'Could not capture a preview frame.';
      setPreviewError(message);
    } finally {
      setPreviewLoading(false);
    }
  };

  return (
    <div className="wg-detect__stream">
      <div className="wg-detect__stream-note">
        <Wifi size={14} />
        The backend captures a current frame when detection runs. The camera must be reachable from the backend host.
      </div>
      <div className="wg-detect__stream-types" aria-label="Stream type">
        {[['rtsp', 'RTSP'], ['http', 'HTTPS'], ['hls', 'HLS']].map(([type, label]) => (
          <button
            type="button"
            key={type}
            className={streamType === type ? 'is-active' : ''}
            aria-pressed={streamType === type}
            onClick={() => setStreamType(type)}
          >
            {label}
          </button>
        ))}
      </div>
      <TextField
        label="Stream URL"
        value={streamUrl}
        onChange={setStreamUrl}
        placeholder={
          streamType === 'rtsp'
            ? 'rtsp://camera-host:554/stream'
            : streamType === 'hls'
              ? 'https://camera-host/live.m3u8'
              : 'https://camera-host/snapshot.jpg'
        }
      />
      <button
        type="button"
        className="wg-detect__stream-preview-button"
        onClick={capturePreview}
        disabled={!streamUrl.trim() || previewLoading}
      >
        <Camera size={14} />
        {previewLoading ? 'Capturing frame…' : 'Capture preview frame'}
      </button>
      {previewError && <div className="wg-detect__inline-error"><AlertTriangle size={14} /> {previewError}</div>}
      {previewUrl && (
        <div className="wg-detect__stream-preview">
          <img src={previewUrl} alt="Captured live-stream preview frame" />
        </div>
      )}
      <small className="wg-detect__stream-help">
        Preview and detection capture a current frame through the backend. The camera must be reachable from the backend host.
      </small>
    </div>
  );
}

function ResultsPanel({ loading, error, result, confidence, effectiveLocation, effectiveCameraId }) {
  if (loading) {
    return (
      <div className="wg-detect__results-empty">
        <div className="wg-detect__processing">
          <span /><span />
        </div>
        <strong>Running wildlife classifier</strong>
        <small>Analysing input frame…</small>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wg-detect__results-error" role="alert">
        <AlertTriangle size={18} />
        <div>
          <strong>Detection failed</strong>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="wg-detect__results-empty">
        <span className="wg-detect__empty-icon"><Target size={28} /></span>
        <strong>Awaiting analysis</strong>
        <small>Select an input, configure parameters, and run detection.</small>
      </div>
    );
  }

  const risk = (result.risk_level || 'LOW').toUpperCase();
  const detections = Array.isArray(result.detections) ? result.detections : [];

  return (
    <div className="wg-detect__result">
      <div className={`wg-detect__risk wg-detect__risk--${risk.toLowerCase()}`}>
        <AlertTriangle size={18} />
        <div>
          <strong>{risk} risk</strong>
          <span>{result.risk_reason || 'No risk rationale recorded.'}</span>
        </div>
        {result.alert_generated && <b>Alert dispatched</b>}
      </div>

      {result.annotated_image_url && (
        <div className="wg-detect__annotated">
          <img
            src={resolveImageUrl(result.annotated_image_url)}
            alt="Annotated wildlife detection"
            onError={(event) => { event.currentTarget.alt = 'Annotated image unavailable'; }}
          />
        </div>
      )}

      <div className="wg-detect__species">
        <div className="wg-detect__species-header">
          <strong>Identified species</strong>
          <Count
            value={result.total_detections ?? 0}
            format={(value) => `${Math.round(value)} detected`}
            duration={0.8}
          />
        </div>
        {detections.length > 0 ? detections.map((detection, index) => (
          <div className="wg-detect__species-row" key={`${detection.species}-${index}`}>
            <span className="wg-detect__species-index">{index + 1}</span>
            <div>
              <div className="wg-detect__species-name">
                <strong>{(detection.species || 'Unknown').replace(/_/g, ' ')}</strong>
                <b>{Math.round((detection.confidence ?? 0) * 100)}%</b>
              </div>
              <div className="wg-detect__confidence-bar">
                <span
                  style={{ width: `${Math.round((detection.confidence ?? 0) * 100)}%` }}
                  className={`is-${risk.toLowerCase()}`}
                />
              </div>
              {detection.bbox && (
                <small>
                  bbox [{Math.round(detection.bbox.x1 || 0)}, {Math.round(detection.bbox.y1 || 0)}, {Math.round(detection.bbox.x2 || 0)}, {Math.round(detection.bbox.y2 || 0)}]
                </small>
              )}
            </div>
          </div>
        )) : (
          <div className="wg-detect__no-detections">
            No wildlife detected above {Math.round(confidence * 100)}% confidence.
          </div>
        )}
      </div>

      {Array.isArray(result.video_timeline) && (
        <div className="wg-detect__video-timeline">
          <div className="wg-detect__video-timeline-header">
            <strong>Video detection timeline</strong>
            <span>{result.video_frames_analyzed ?? 0} frames · sampled every second</span>
          </div>
          {result.video_timeline.length > 0 ? result.video_timeline.map((frame) => (
            <div className="wg-detect__video-frame" key={frame.timestamp_seconds}>
              <time>{formatVideoTimestamp(frame.timestamp_seconds)}</time>
              <div>
                {frame.detections.map((detection, index) => (
                  <span key={`${detection.species}-${index}`}>
                    {detection.species.replace(/_/g, ' ')}
                    <b>{Math.round((detection.confidence ?? 0) * 100)}%</b>
                  </span>
                ))}
              </div>
            </div>
          )) : (
            <div className="wg-detect__video-empty">
              No wildlife detected above {Math.round(confidence * 100)}% confidence in the sampled frames.
            </div>
          )}
          <small className="wg-detect__video-note">
            Species are classified per sampled frame; this model does not localize or count individual animals.
          </small>
        </div>
      )}

      <div className="wg-detect__meta">
        <div><span>Location</span><strong>{result.location_tag || effectiveLocation || '—'}</strong></div>
        <div><span>Camera</span><strong>{result.camera_id || effectiveCameraId || '—'}</strong></div>
        <div><span>Timestamp</span><strong>{fmtTimestamp(result.timestamp)}</strong></div>
        <div><span>Status</span><strong>Completed</strong></div>
      </div>
    </div>
  );
}

function formatVideoTimestamp(seconds) {
  const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  const timeParts = [minutes, remainingSeconds].map((part) => String(part).padStart(2, '0'));
  if (hours > 0) timeParts.unshift(String(hours).padStart(2, '0'));
  return timeParts.join(':');
}
