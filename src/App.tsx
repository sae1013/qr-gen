import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import QRCode from 'react-qr-code'
import './App.css'

type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H'

const ERROR_LEVEL_OPTIONS: Array<{
  label: string
  description: string
  value: ErrorCorrectionLevel
}> = [
  { label: 'L · 7% recovery', value: 'L', description: 'Use for long data' },
  { label: 'M · 15% recovery', value: 'M', description: 'Balanced choice' },
  { label: 'Q · 25% recovery', value: 'Q', description: 'Better for print' },
  { label: 'H · 30% recovery', value: 'H', description: 'Handles damage' },
]

const SIZE_RANGE = {
  min: 160,
  max: 400,
}
const PREVIEW_BOX_SIZE = SIZE_RANGE.max

const RECOMMENDED_PAYLOAD_LENGTH = 400
const DEFAULT_VALUE = 'https://qr-gen.app/demo-link'

function App() {
  const [payload, setPayload] = useState<string>(DEFAULT_VALUE)
  const [size, setSize] = useState<number>(260)
  const [fgColor, setFgColor] = useState<string>('#111827')
  const [bgColor, setBgColor] = useState<string>('#ffffff')
  const [errorLevel, setErrorLevel] = useState<ErrorCorrectionLevel>('M')
  const exportContainerRef = useRef<HTMLDivElement | null>(null)

  const payloadHint = useMemo(() => {
    if (!payload.trim()) {
      return 'Enter a URL, phone number, or any short snippet.'
    }

    if (payload.length > RECOMMENDED_PAYLOAD_LENGTH) {
      return 'Long content can create dense QR codes. Shorten if scanning becomes difficult.'
    }

    return ''
  }, [payload])

  const handlePayloadChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setPayload(event.target.value)
  }

  const handleSizeChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSize(Number(event.target.value))
  }

  const handleColorChange =
    (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) =>
      setter(event.target.value)

  const previewScale = size / PREVIEW_BOX_SIZE

  const getCurrentSvgMarkup = () => {
    const svgElement = exportContainerRef.current?.querySelector('svg') as SVGSVGElement | null
    if (!svgElement) {
      return null
    }

    const serializer = new XMLSerializer()
    return serializer.serializeToString(svgElement)
  }

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownload = (format: 'svg' | 'jpg') => {
    const svgMarkup = getCurrentSvgMarkup()
    if (!svgMarkup) return

    if (format === 'svg') {
      downloadBlob(new Blob([svgMarkup], { type: 'image/svg+xml' }), 'qr-code.svg')
      return
    }

    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml' })
    const svgUrl = URL.createObjectURL(svgBlob)
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(svgUrl)
        return
      }
      context.fillStyle = bgColor
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (blob) => {
          if (blob) {
            downloadBlob(blob, 'qr-code.jpg')
          }
          URL.revokeObjectURL(svgUrl)
        },
        'image/jpeg',
        0.92,
      )
    }
    image.onerror = () => {
      URL.revokeObjectURL(svgUrl)
    }
    image.src = svgUrl
  }

  const handleReset = () => {
    setPayload(DEFAULT_VALUE)
    setFgColor('#111827')
    setBgColor('#ffffff')
    setErrorLevel('M')
    setSize(260)
  }

  const isPayloadReady = Boolean(payload.trim())

  return (
    <div className="app-shell">
      <div className="app-frame">
        <header className="hero">
          <p className="hero__eyebrow">QR-GEN</p>
          <h1>Generate shareable QR codes instantly</h1>
          <p className="hero__description">
            Type or paste any text and preview a crisp QR code in real time. Fine-tune error
            correction, size, and colors to match your brand before exporting.
          </p>
        </header>

        <div className="qr-grid">
          <section className="panel form-panel">
            <div className="panel__header">
              <div>
                <p className="panel__eyebrow">Payload</p>
                <h2>What should the QR code encode?</h2>
              </div>
              <button className="ghost-button" type="button" onClick={handleReset}>
                Reset
              </button>
            </div>

            <div className="form-grid">
              <label className="field">
                <span className="field__label">Content</span>
                <textarea
                  className="field__textarea"
                  placeholder="https://your-domain.com/landing"
                  value={payload}
                  onChange={handlePayloadChange}
                />
                {payloadHint && <span className="field__hint">{payloadHint}</span>}
              </label>

              <label className="field">
                <span className="field__label">Error correction</span>
                <select
                  className="field__select"
                  value={errorLevel}
                  onChange={(event) => setErrorLevel(event.target.value as ErrorCorrectionLevel)}
                >
                  {ERROR_LEVEL_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <span className="field__hint">
                  {ERROR_LEVEL_OPTIONS.find((option) => option.value === errorLevel)?.description}
                </span>
              </label>

              <label className="field">
                <span className="field__label">Size ({size}px)</span>
                <input
                  className="field__range"
                  type="range"
                  min={SIZE_RANGE.min}
                  max={SIZE_RANGE.max}
                  step={20}
                  value={size}
                  onChange={handleSizeChange}
                />
                <span className="field__hint">
                  Larger sizes are easier to scan on printed materials.
                </span>
              </label>

              <div className="color-pickers">
                <label className="field">
                  <span className="field__label">Foreground</span>
                  <div className="color-input">
                    <input type="color" value={fgColor} onChange={handleColorChange(setFgColor)} />
                    <input
                      type="text"
                      value={fgColor}
                      onChange={handleColorChange(setFgColor)}
                      className="color-input__text"
                    />
                  </div>
                </label>

                <label className="field">
                  <span className="field__label">Background</span>
                  <div className="color-input">
                    <input type="color" value={bgColor} onChange={handleColorChange(setBgColor)} />
                    <input
                      type="text"
                      value={bgColor}
                      onChange={handleColorChange(setBgColor)}
                      className="color-input__text"
                    />
                  </div>
                </label>
              </div>
            </div>
          </section>

          <section className="panel preview-panel">
            <div className="panel__header">
              <div>
                <p className="panel__eyebrow">Preview</p>
                <h2>Ready-to-share QR code</h2>
              </div>
              <div className="preview-actions">
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => handleDownload('svg')}
                  disabled={!isPayloadReady}
                >
                  Download SVG
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => handleDownload('jpg')}
                  disabled={!isPayloadReady}
                >
                  Download JPG
                </button>
              </div>
            </div>

            <div className="preview-card">
              {isPayloadReady ? (
                <div className="preview-card__qr-wrapper">
                  <QRCode
                    value={payload}
                    bgColor={bgColor}
                    fgColor={fgColor}
                    level={errorLevel}
                    size={PREVIEW_BOX_SIZE}
                    className="preview-card__qr"
                    style={{ transform: `scale(${previewScale})` }}
                  />
                </div>
              ) : (
                <div className="preview-card__placeholder">
                  <p>Start typing to generate a QR code</p>
                </div>
              )}
            </div>

            <dl className="qr-meta">
              <div>
                <dt>Characters</dt>
                <dd>{payload.length}</dd>
              </div>
              <div>
                <dt>Error correction</dt>
                <dd>{errorLevel}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{size}px</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
      <div className="qr-export-layer" aria-hidden ref={exportContainerRef}>
        {isPayloadReady && (
          <QRCode
            value={payload}
            bgColor={bgColor}
            fgColor={fgColor}
            level={errorLevel}
            size={size}
          />
        )}
      </div>
    </div>
  )
}

export default App
