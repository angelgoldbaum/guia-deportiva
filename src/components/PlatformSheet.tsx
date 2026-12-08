import { useState } from 'react'
import { KIND_LABEL, PLATFORMS, type PlatformKind } from '../data/platforms'

interface Props {
  title: string
  subtitle?: string
  initial: string[]
  onSave: (ids: string[]) => void
  onReset?: () => void
  onClose: () => void
}

const KINDS: PlatformKind[] = ['abierta', 'paga', 'streaming']

/** Hoja inferior para elegir plataformas (corregir un partido o "mis plataformas") */
export function PlatformSheet({ title, subtitle, initial, onSave, onReset, onClose }: Props) {
  const [sel, setSel] = useState<string[]>(initial)
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <h2>{title}</h2>
        {subtitle && <p className="sheet-sub">{subtitle}</p>}
        <div className="sheet-scroll">
          {KINDS.map((k) => (
            <section key={k}>
              <h3>{KIND_LABEL[k]}</h3>
              <div className="pick-grid">
                {PLATFORMS.filter((p) => p.kind === k).map((p) => (
                  <label key={p.id} className={`pick ${sel.includes(p.id) ? 'on' : ''}`} style={{ ['--pc' as string]: p.color }}>
                    <input type="checkbox" checked={sel.includes(p.id)} onChange={() => toggle(p.id)} />
                    <span className="dot" />
                    {p.name}
                  </label>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="sheet-actions">
          {onReset && (
            <button className="btn ghost" onClick={onReset}>
              Restaurar
            </button>
          )}
          <button className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary" onClick={() => onSave(sel)}>
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}
