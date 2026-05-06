import { useMemo, useRef, useState } from "react";

const API_BASE = "http://127.0.0.1:8100";

function toAbsolute(url) {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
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

  return (
    <div className="page">
      <main className="content">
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
            <h2>AI 분석 결과</h2>
            <p>업로드 원본이 아닌, 검출된 동물 크롭 이미지 기준 결과입니다.</p>
            <div className="result-body">
              <img src={toAbsolute(result.cropped_image)} alt="크롭된 동물" />
              <ul>
                {result.predictions.map((item) => (
                  <li key={item.label}>
                    <div className="label-row">
                      <strong>{item.label}</strong>
                      <span>{item.confidence}%</span>
                    </div>
                    <div className="bar">
                      <div style={{ width: `${item.confidence}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <button onClick={reset}>다른 파일 분석하기</button>
          </section>
        )}

        {error && <p className="error">{error}</p>}
      </main>
    </div>
  );
}
