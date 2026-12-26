import { useState, type FormEvent } from 'react';
import { useApp } from '../../context/AppContext';
import { Field } from '../../components/ui';
import { api } from '../../lib/api';
import { Load, Table } from './AdminPage';

type Input = { key: string; label: string; type?: 'number' | 'checkbox' | 'date' | 'country' | 'discount' };
const config: Record<string, Input[]> = {
  clubs: [{ key: 'name', label: 'Name' }, { key: 'league', label: 'League' }, { key: 'country', label: 'Country', type: 'country' }],
  countries: [{ key: 'name', label: 'Name' }, { key: 'code', label: 'Code' }, { key: 'confederation', label: 'Confederation' }],
  categories: [{ key: 'name', label: 'Name' }, { key: 'description', label: 'What it means' }, { key: 'rank', label: 'Display order', type: 'number' }],
  seasons: [{ key: 'name', label: 'Name' }, { key: 'startYear', label: 'Start year', type: 'number' }, { key: 'isCurrent', label: 'Current', type: 'checkbox' }],
  coupons: [{ key: 'code', label: 'Code' }, { key: 'type', label: 'Type', type: 'discount' }, { key: 'value', label: 'Value', type: 'number' }, { key: 'minSubtotal', label: 'Min. spend', type: 'number' },
    { key: 'usageLimit', label: 'Use limit (0 = none)', type: 'number' }, { key: 'expiresAt', label: 'Expires', type: 'date' }, { key: 'isActive', label: 'Active', type: 'checkbox' }],
};

export function RefTab({ kind }: { kind: string }) {
  const { meta, reloadMeta, toast } = useApp();
  const [editing, setEditing] = useState<any>(null);
  const [version, setVersion] = useState(0);
  const inputs = config[kind];

  const show = (row: any, i: Input) => {
    if (i.type === 'country') return meta?.countries.find((c) => c._id === row[i.key])?.name ?? '—';
    if (i.type === 'checkbox') return row[i.key] ? 'Yes' : 'No';
    if (i.type === 'date') return row[i.key]?.slice(0, 10) ?? '—';
    return String(row[i.key] ?? '');
  };

  return (
    <Load<any[]> path={`/admin/ref/${kind}`}>
      {(rows, reload) => {
        const done = () => { setEditing(null); setVersion((v) => v + 1); reload(); reloadMeta(); };
        const submit = async (e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const body = Object.fromEntries(inputs.map((i) => {
            const v = fd.get(i.key);
            return [i.key, i.type === 'checkbox' ? v === 'on' : i.type === 'number' ? Number(v) : i.type === 'date' ? v || null : v];
          }));
          try {
            await api(`/admin/ref/${kind}${editing ? `/${editing._id}` : ''}`, { method: editing ? 'PUT' : 'POST', body });
            toast('Saved');
            done();
          } catch (err) { toast((err as Error).message); }
        };
        const remove = async (id: string) => {
          if (!confirm('Delete this entry?')) return;
          try { await api(`/admin/ref/${kind}/${id}`, { method: 'DELETE' }); done(); } catch (err) { toast((err as Error).message); }
        };
        return (
          <div className="space-y-4">
            <form key={`${editing?._id}-${version}`} onSubmit={submit} className="card grid items-end gap-3 p-5 sm:grid-cols-3">
              {inputs.map((i) => {
                const value = editing?.[i.key];
                if (i.type === 'checkbox') return <label key={i.key} className="flex items-center gap-2 py-2 text-sm"><input type="checkbox" name={i.key} defaultChecked={value ?? i.key === 'isActive'} />{i.label}</label>;
                if (i.type === 'country' || i.type === 'discount') return (
                  <label key={i.key} className="text-sm font-semibold text-muted">{i.label}
                    <select name={i.key} className="field mt-1.5 text-white" defaultValue={value} required>
                      {i.type === 'country' ? meta?.countries.map((c) => <option key={c._id} value={c._id}>{c.name}</option>) : <><option value="percent">Percent</option><option value="flat">Fixed NPR</option></>}
                    </select>
                  </label>
                );
                return <Field key={i.key} label={i.label} name={i.key} type={i.type ?? 'text'} required={i.key === 'name' || i.key === 'code' && kind === 'coupons' || i.type === 'number'}
                  defaultValue={i.type === 'date' ? value?.slice(0, 10) : value ?? (i.type === 'number' ? 0 : '')} />;
              })}
              <div className="flex gap-2">
                <button className="btn-primary">{editing ? 'Save changes' : 'Add'}</button>
                {editing && <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>}
              </div>
            </form>
            <Table head={[...inputs.map((i) => i.label), '']}>
              {rows.map((r) => (
                <tr key={r._id}>
                  {inputs.map((i) => <td key={i.key}>{show(r, i)}</td>)}
                  <td className="whitespace-nowrap"><button className="mr-3 font-bold text-lime" onClick={() => setEditing(r)}>Edit</button><button className="text-red-400" onClick={() => remove(r._id)}>Delete</button></td>
                </tr>
              ))}
            </Table>
          </div>
        );
      }}
    </Load>
  );
}
