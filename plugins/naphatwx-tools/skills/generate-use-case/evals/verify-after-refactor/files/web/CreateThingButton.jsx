import { useState } from 'react';
import { usePermissions } from './usePermissions';
import { CreateThingDialog } from './CreateThingDialog';

export function CreateThingButton({ owner }) {
  const { can } = usePermissions();
  const [open, setOpen] = useState(false);
  if (!can('things.create')) return null;
  if (owner.archived) {
    return (
      <div>
        <button disabled>Create</button>
        <p>This owner is archived. Ask an admin to restore it.</p>
      </div>
    );
  }
  return (
    <>
      <button onClick={() => setOpen(true)}>Create</button>
      {open && <CreateThingDialog owner={owner} onClose={() => setOpen(false)} />}
    </>
  );
}
