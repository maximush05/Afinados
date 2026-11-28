import { useEffect, useState } from 'react';
import type { FixedService, Occurrence, SpecialEvent } from '../types';
import { WEEKDAYS, addDays, formatDateLong, todayISO } from '../lib/dates';
import { COLORS } from '../lib/roles';
import { useApp } from '../store/AppStore';
import { Field, Modal } from './ui';

const PALETTE = [COLORS.voz, COLORS.bajo, COLORS.bateria, COLORS.piano, COLORS.guitarra, COLORS.tech];

function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex gap-2">
      {PALETTE.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={`Color ${c}`}
          className="h-8 w-8 rounded-full border-2"
          style={{ background: c, borderColor: value === c ? '#fff' : 'transparent', boxShadow: `0 0 12px -2px ${c}` }}
        />
      ))}
    </div>
  );
}

export function FixedModal({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: FixedService }) {
  const { actions } = useApp();
  const blank: Omit<FixedService, 'id'> = { name: '', weekday: 0, time: '19:00', rehearsalDaysBefore: 0, rehearsalTime: '17:00', active: true, color: COLORS.guitarra };
  const [f, setF] = useState<Omit<FixedService, 'id'> & { id?: string }>(initial ?? blank);
  useEffect(() => setF(initial ?? blank), [initial, open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Editar servicio fijo' : 'Nuevo servicio fijo'}
      footer={
        <>
          <button className="btn-ghost flex-1" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn-primary flex-1"
            disabled={!f.name.trim()}
            onClick={async () => {
              await actions.saveFixed(f);
              onClose();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      <Field label="Nombre">
        <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ej.: Domingo — Jóvenes" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Día">
          <select className="input" value={f.weekday} onChange={(e) => setF({ ...f, weekday: Number(e.target.value) })}>
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Horario">
          <input type="time" className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
        </Field>
        <Field label="Ensayo">
          <select className="input" value={f.rehearsalDaysBefore} onChange={(e) => setF({ ...f, rehearsalDaysBefore: Number(e.target.value) })}>
            <option value={0}>Mismo día</option>
            <option value={1}>1 día antes</option>
            <option value={2}>2 días antes</option>
            <option value={3}>3 días antes</option>
          </select>
        </Field>
        <Field label="Hora de ensayo">
          <input type="time" className="input" value={f.rehearsalTime} onChange={(e) => setF({ ...f, rehearsalTime: e.target.value })} />
        </Field>
      </div>
      <Field label="Color">
        <ColorPicker value={f.color} onChange={(color) => setF({ ...f, color })} />
      </Field>
      <label className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-3">
        <span className="text-sm">{f.active ? 'Activo (se repite cada semana)' : 'Pausado'}</span>
        <input type="checkbox" className="h-5 w-5 accent-[#00F0FF]" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
      </label>
    </Modal>
  );
}

export function EventModal({ open, onClose, initial, date }: { open: boolean; onClose: () => void; initial?: SpecialEvent; date?: string }) {
  const { actions } = useApp();
  const mk = (): Omit<SpecialEvent, 'id'> & { id?: string } =>
    initial ?? { name: '', date: date ?? addDays(todayISO(), 7), time: '20:00', rehearsalDate: '', rehearsalTime: '18:00', note: '', color: COLORS.piano };
  const [e, setE] = useState(mk);
  useEffect(() => setE(mk()), [initial, date, open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Editar evento especial' : 'Nuevo evento especial'}
      footer={
        <>
          <button className="btn-ghost flex-1" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn-primary flex-1"
            disabled={!e.name.trim() || !e.date}
            onClick={async () => {
              await actions.saveEvent({ ...e, rehearsalDate: e.rehearsalDate || undefined });
              onClose();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      <Field label="Nombre">
        <input className="input" value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} placeholder="Ej.: Concierto de Pascua" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha">
          <input type="date" className="input" value={e.date} onChange={(x) => setE({ ...e, date: x.target.value })} />
        </Field>
        <Field label="Hora">
          <input type="time" className="input" value={e.time} onChange={(x) => setE({ ...e, time: x.target.value })} />
        </Field>
        <Field label="Fecha de ensayo">
          <input type="date" className="input" value={e.rehearsalDate ?? ''} onChange={(x) => setE({ ...e, rehearsalDate: x.target.value })} />
        </Field>
        <Field label="Hora de ensayo">
          <input type="time" className="input" value={e.rehearsalTime ?? ''} onChange={(x) => setE({ ...e, rehearsalTime: x.target.value })} />
        </Field>
      </div>
      <Field label="Nota">
        <textarea className="input min-h-[70px]" value={e.note ?? ''} onChange={(x) => setE({ ...e, note: x.target.value })} />
      </Field>
      <Field label="Color">
        <ColorPicker value={e.color} onChange={(color) => setE({ ...e, color })} />
      </Field>
    </Modal>
  );
}

/** Excepción de un solo día sobre una ocurrencia de un servicio fijo. */
export function ExceptionModal({ open, onClose, occ }: { open: boolean; onClose: () => void; occ: Occurrence }) {
  const { actions, data } = useApp();
  const existing = data.exceptions.find((x) => x.fixedServiceId === occ.refId && x.date === occ.date);
  const base = data.fixed.find((f) => f.id === occ.refId);
  const [name, setName] = useState(occ.name);
  const [time, setTime] = useState(occ.time);
  const [rTime, setRTime] = useState(occ.rehearsalTime ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  useEffect(() => {
    setName(occ.name);
    setTime(occ.time);
    setRTime(occ.rehearsalTime ?? '');
    setNote(existing?.note ?? '');
  }, [occ, open, existing]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cambiar solo esta fecha"
      footer={
        <>
          <button className="btn-ghost flex-1" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn-primary flex-1"
            onClick={async () => {
              await actions.saveException({
                fixedServiceId: occ.refId,
                date: occ.date,
                name: name !== base?.name ? name : undefined,
                time: time !== base?.time ? time : undefined,
                rehearsalTime: rTime !== base?.rehearsalTime ? rTime : undefined,
                note: note || undefined,
                cancelled: false,
              });
              onClose();
            }}
          >
            Guardar excepción
          </button>
        </>
      }
    >
      <p className="mb-4 rounded-xl border border-piano/30 bg-piano/10 p-3 text-sm text-piano">
        Este cambio aplica solo al {formatDateLong(occ.date)}. Las semanas siguientes siguen siendo <strong>{base?.name}</strong>.
      </p>
      <Field label="Nombre para esta fecha">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Reunión de Mujeres" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Horario">
          <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
        <Field label="Hora de ensayo">
          <input type="time" className="input" value={rTime} onChange={(e) => setRTime(e.target.value)} />
        </Field>
      </div>
      <Field label="Nota">
        <textarea className="input min-h-[70px]" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </Modal>
  );
}
