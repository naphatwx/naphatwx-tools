import { useState } from 'react';
import { toast } from './toast';

export function CreateThingDialog({ owner, onClose }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    const res = await fetch(`/api/owners/${owner.id}/things`, { method: 'POST', body: JSON.stringify({ name }) });
    if (res.ok) {
      toast(`${name} was created.`);
      onClose();
    }
  }

  return (
    <form onSubmit={submit}>
      <input value={name} onChange={e => setName(e.target.value)} />
      {error && <p>{error}</p>}
      <button type="submit">Create</button>
    </form>
  );
}
