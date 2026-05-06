import { useMemo, useRef, useState } from "react";

const API_BASE = "http://127.0.0.1:8100";

function toAbsolute(url) {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

function FlowArrow() {
  return (
    <div className="flow-arrow" aria-hidden>
      <span className="flow-arrow-icon">›</span>
    </div>
  );
}

function OriginalWithDetection({ src, detection }) {
  const [dims, setDims] = useState({ w: 0, h: 0 });

  const onImgLoad = (e) => {
    const el = e.currentTarget;
    setDims({ w: el.naturalWidth, h: el.naturalHeight });
  };

  const boxPct =
    detection && dims.w > 0 && dims.h > 0
      ? {
          left: (detection.x1 / dims.w) * 100,
          top: (detection.y1 / dims.h) * 100,
          width: ((detection.x2 - detection.x1) / dims.w) * 100,
          height: ((detection.y2 - detection.y1) / dims.h) * 100,
        }
      : null;

  return (
    <div className="panel-image-frame">
      <div className="detect-frame">
        <img src={src} alt="원본 및 YOLO 검출" onLoad={onImgLoad} />
        {boxPct && (
          <>
            <div
              className="bbox"
              style={{
                left: `${boxPct.left}%`,
                top: `${boxPct.top}%`,
                width: `${boxPct.width}%`,
                height: `${boxPct.height}%`,
              }}
            />
            <div
              className="bbox-label"
              style={{
                left: `${boxPct.left}%`,
                top: `${boxPct.top}%`,
              }}
            >
              {detection.label}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const previewName = useMemo(() => selectedFile?.name ?? "", [selectedFile]);

  const analyze = async (fileToAnalyze) => {
    if (!fileToAnalyze) return;

    setIsLoading(true);
    setProgress(10);
    setError("");

    const progressTimer = setInterval(() => {
      setProgress((prev) => (prev >= 90 ? prev : prev + 8));
    }, 250);

    try {
      const formData = new FormData();
      formData.append("file", fileToAnalyze);

      const response = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "분석 중 오류가 발생했습니다.");
      }

      const data = await response.json();
      setProgress(100);
      setTimeout(() => {
        setResult(data);
        setIsLoading(false);
      }, 350);
    } catch (e) {
      setError(e.message);
      setIsLoading(false);
    } finally {
      clearInterval(progressTimer);
    }
  };

  const onPickFile = (file) => {
    if (!file || !file.type.startsWith("image/")) {
      setError("이미지 파일만 업로드 가능합니다.");
      return;
    }
    setError("");
    setResult(null);
    setSelectedFile(file);
    analyze(file);
  };

  const onInputChange = (e) => {
    const file = e.target.files?.[0];
    onPickFile(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    onPickFile(file);
  };

  const reset = () => {
    setSelectedFile(null);
    setResult(null);
    setError("");
    setIsLoading(false);
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const yoloDescription = result?.detection
    ? "YOLO가 원본에서 동물 후보 영역(빨간 박스)을 검출했습니다. 박스 이름은 그 영역을 잘라 CNN이 추정한 종입니다."
    : "YOLO가 개체를 검출하지 않아, 원본 전체가 CNN 입력으로 사용되었습니다.";

  return (
    <div className="page">
      <main className={`content ${result ? "content--wide" : ""}`}>
        {!result && (
          <>
            <h1>AI 동물 개체 인식</h1>
            <p className="subtitle">
              사진이나 영상을 올리면 <strong>AI가 어떤 동물인지 바로 알려드려요</strong>
            </p>

            <section
              className={`dropzone ${dragOver ? "drag-over" : ""} ${
                isLoading ? "loading" : ""
              }`}
              onClick={() => !isLoading && inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              {!selectedFile && !isLoading && (
                <>
                  <div className="cloud">☁</div>
                  <p>파일을 드래그 하거나 클릭하여 업로드하세요</p>
                  <div className="format-row">
                    <span>이미지 JPG, PNG (최대 10MB)</span>
                  </div>
                </>
              )}

              {selectedFile && !isLoading && (
                <>
                  <div className="cloud">☁</div>
                  <p className="filename">{previewName}</p>
                </>
              )}

              {isLoading && (
                <>
                  <div className="cloud">☁</div>
                  <p className="filename">{previewName}</p>
                  <div className="progress-wrap">
                    <div className="progress">
                      <div style={{ width: `${progress}%` }} />
                    </div>
                    <span>AI 분석 중</span>
                  </div>
                </>
              )}
            </section>
            <input ref={inputRef} type="file" hidden accept="image/*" onChange={onInputChange} />
          </>
        )}

        {result && (
          <section className="result-card">
            <header className="result-header">
              <h2>AI 분석 결과</h2>
              <p className="result-subtitle">
                업로드 원본이 아닌, 검출된 동물 크롭 이미지 기준 결과입니다.
              </p>
            </header>

            <div className="pipeline">
              <article className="pipeline-panel">
                <h3 className="pipeline-panel-title">원본 사진 및 검출 (YOLO)</h3>
                <p className="pipeline-panel-desc">{yoloDescription}</p>
                <OriginalWithDetection
                  src={toAbsolute(result.original_image)}
                  detection={result.detection}
                />
              </article>

              <FlowArrow />

              <article className="pipeline-panel">
                <h3 className="pipeline-panel-title">크롭 이미지 (CNN 입력)</h3>
                <p className="pipeline-panel-desc">
                  이 크롭 이미지가 CNN 분류기로 전달되었습니다.
                </p>
                <div className="panel-image-frame">
                  <img src={toAbsolute(result.cropped_image)} alt="CNN 입력 크롭" />
                </div>
              </article>

              <FlowArrow />

              <article className="pipeline-panel pipeline-panel--results">
                <h3 className="pipeline-panel-title">CNN 분류 결과 및 확률</h3>
                <p className="pipeline-panel-desc pipeline-panel-desc--spacer">
                  상위 {result.predictions.length}개 클래스 확률입니다.
                </p>
                <ul className="prediction-list">
                  {result.predictions.map((item, index) => (
                    <li key={`${item.label}-${index}`}>
                      <div className="label-row">
                        <span className="pred-label">{item.label}</span>
                        <span className="pred-pct">{item.confidence}%</span>
                      </div>
                      <div className="bar">
                        <div
                          className={index === 0 ? "bar-fill bar-fill--primary" : "bar-fill bar-fill--secondary"}
                          style={{ width: `${Math.min(100, item.confidence)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            <div className="result-actions">
              <button type="button" className="btn-pipeline" onClick={reset}>
                새 파일 업로드 및 전체 파이프라인 분석
              </button>
            </div>
          </section>
        )}

        {error && <p className="error">{error}</p>}
      </main>
    </div>
  );
}
